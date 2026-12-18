import { NextResponse } from "next/server";
import { describeGarmentOptional, GeminiError, runOptionalGeminiImageEdit } from "@/lib/server/gemini";
import { runClothingTryOn, TryOnError } from "@/lib/server/gradio-tryon";

export const maxDuration = 60;

interface GarmentInput {
  imageUrl: string;
  label?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      userImageUrl?: string;
      garments?: GarmentInput[];
      garmentImageUrl?: string;
      garmentDescription?: string;
      autoCrop?: boolean;
      variations?: number;
      engine?: "free-gradio" | "gemini-image";
    };

    const userImageUrl = body.userImageUrl?.trim();
    const garments: GarmentInput[] =
      body.garments && body.garments.length > 0
        ? body.garments.filter((g) => Boolean(g.imageUrl))
        : body.garmentImageUrl
          ? [{ imageUrl: body.garmentImageUrl, label: body.garmentDescription }]
          : [];

    if (!userImageUrl) {
      return NextResponse.json({ error: "Please upload your photograph first." }, { status: 400 });
    }
    if (garments.length === 0) {
      return NextResponse.json(
        { error: "Please upload or select at least one clothing reference image." },
        { status: 400 }
      );
    }

    const variationCount = Math.min(2, Math.max(1, body.variations || 1));
    const useGeminiImage = body.engine === "gemini-image";

    if (useGeminiImage) {
      const results: Array<{ variationLabel: string; imageUrl: string; garmentUsed: string }> = [];
      for (let v = 0; v < variationCount; v++) {
        const refImages = [userImageUrl, ...garments.map((g) => g.imageUrl)];
        const labels = garments.map((g, idx) => g.label || `Garment ${idx + 1}`).join(" + ");
        const edited = await runOptionalGeminiImageEdit({
          request,
          images: refImages,
          prompt: `Dress the exact person from the first photograph in the exact uploaded clothing item(s) (${labels}). Preserve the person's exact face, identity, pose, skin tone, and background. Do not replace the clothing with a different outfit. Variation ${v + 1}.`,
        });
        results.push({
          variationLabel: variationCount > 1 ? `Look Variation ${v + 1}` : "Primary Try-On",
          imageUrl: edited,
          garmentUsed: labels,
        });
      }
      return NextResponse.json({ results, engineUsed: "gemini-2.5-flash-image" });
    }

    // Free Gradio IDM-VTON pipeline (sequentially applies multiple garments for complete outfit combos)
    const results: Array<{
      variationLabel: string;
      imageUrl: string;
      garmentUsed: string;
      maskedImageUrl?: string;
    }> = [];

    const seeds = [42, 108];
    for (let v = 0; v < variationCount; v++) {
      let currentPersonImage = userImageUrl;
      let latestMasked: string | undefined;
      const appliedNames: string[] = [];

      for (let i = 0; i < garments.length; i++) {
        const g = garments[i];
        const caption = await describeGarmentOptional(request, g.imageUrl, g.label);
        appliedNames.push(caption);

        const out = await runClothingTryOn({
          request,
          userImage: currentPersonImage,
          garmentImage: g.imageUrl,
          garmentDescription: caption,
          autoCrop: Boolean(body.autoCrop),
          denoiseSteps: 26,
          seed: seeds[v] + i * 7,
        });

        currentPersonImage = out.resultImageUrl;
        latestMasked = out.maskedImageUrl;
      }

      results.push({
        variationLabel:
          variationCount > 1
            ? `Variation ${v + 1} (Seed ${seeds[v]})`
            : garments.length > 1
              ? `Complete Outfit (${garments.length} pieces)`
              : "Virtual Clothing Try-On",
        imageUrl: currentPersonImage,
        garmentUsed: appliedNames.join(" + "),
        maskedImageUrl: latestMasked,
      });
    }

    return NextResponse.json({
      results,
      engineUsed: "IDM-VTON (Free ZeroGPU)",
    });
  } catch (err) {
    if (err instanceof TryOnError || err instanceof GeminiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    const msg = err instanceof Error ? err.message : "Clothing try-on failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
