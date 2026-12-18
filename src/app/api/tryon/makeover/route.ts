import { NextResponse } from "next/server";
import { describeGarmentOptional, GeminiError, runOptionalGeminiImageEdit } from "@/lib/server/gemini";
import { runClothingTryOn, runHairstyleTryOn, TryOnError } from "@/lib/server/gradio-tryon";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      userImageUrl?: string;
      garmentImageUrl?: string;
      garmentLabel?: string;
      hairstyleImageUrl?: string;
      hairstyleLabel?: string;
      occasion?: string;
      variations?: number;
      engine?: "free-gradio" | "gemini-image";
    };

    const userImageUrl = body.userImageUrl?.trim();
    const garmentImageUrl = body.garmentImageUrl?.trim();
    const hairstyleImageUrl = body.hairstyleImageUrl?.trim();

    if (!userImageUrl) {
      return NextResponse.json({ error: "Please upload your portrait photograph first." }, { status: 400 });
    }
    if (!garmentImageUrl && !hairstyleImageUrl) {
      return NextResponse.json(
        { error: "Please select or upload at least a garment or hairstyle reference for your makeover." },
        { status: 400 }
      );
    }

    const variationCount = Math.min(2, Math.max(1, body.variations || 1));

    if (body.engine === "gemini-image") {
      const imgs = [userImageUrl, garmentImageUrl, hairstyleImageUrl].filter(Boolean) as string[];
      const results: Array<{ variationLabel: string; imageUrl: string }> = [];
      for (let v = 0; v < variationCount; v++) {
        const edited = await runOptionalGeminiImageEdit({
          request,
          images: imgs,
          prompt: `Create a cohesive ${body.occasion || "editorial"} makeover for the exact person in image 1, preserving their facial identity. ${garmentImageUrl ? `Apply the clothing from the garment reference (${body.garmentLabel || "selected outfit"}). ` : ""}${hairstyleImageUrl ? `Apply the hairstyle from the hairstyle reference (${body.hairstyleLabel || "selected hairstyle"}). ` : ""}Variation ${v + 1}.`,
        });
        results.push({
          variationLabel: `Makeover Variation ${v + 1}`,
          imageUrl: edited,
        });
      }
      return NextResponse.json({ results, engineUsed: "gemini-2.5-flash-image" });
    }

    const results: Array<{
      variationLabel: string;
      imageUrl: string;
      hairStageImageUrl?: string;
    }> = [];

    const blendingModes: Array<"Article" | "Alternative_v1"> = ["Article", "Alternative_v1"];
    const seeds = [42, 99];
    const garmentDesc = garmentImageUrl
      ? await describeGarmentOptional(request, garmentImageUrl, body.garmentLabel)
      : "";

    for (let i = 0; i < variationCount; i++) {
      let currentImage = userImageUrl;
      let hairStageImageUrl: string | undefined;

      if (hairstyleImageUrl) {
        const hairOut = await runHairstyleTryOn({
          request,
          faceImage: currentImage,
          shapeImage: hairstyleImageUrl,
          colorImage: hairstyleImageUrl,
          blending: blendingModes[i],
        });
        currentImage = hairOut.resultImageUrl;
        hairStageImageUrl = hairOut.resultImageUrl;
      }

      if (garmentImageUrl) {
        const clothOut = await runClothingTryOn({
          request,
          userImage: currentImage,
          garmentImage: garmentImageUrl,
          garmentDescription: garmentDesc,
          autoCrop: false,
          denoiseSteps: 26,
          seed: seeds[i],
        });
        currentImage = clothOut.resultImageUrl;
      }

      results.push({
        variationLabel:
          variationCount > 1
            ? `Makeover Look ${i + 1} (${body.occasion || "Editorial"})`
            : `Complete ${body.occasion || "Editorial"} Makeover`,
        imageUrl: currentImage,
        hairStageImageUrl,
      });
    }

    return NextResponse.json({
      results,
      engineUsed: "HairFastGAN + IDM-VTON (Free ZeroGPU)",
    });
  } catch (err) {
    if (err instanceof TryOnError || err instanceof GeminiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    const msg = err instanceof Error ? err.message : "Complete makeover generation failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
