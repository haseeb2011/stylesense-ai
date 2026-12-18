import { NextResponse } from "next/server";
import { GeminiError, runOptionalGeminiImageEdit } from "@/lib/server/gemini";
import { runHairstyleTryOn, TryOnError } from "@/lib/server/gradio-tryon";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      userImageUrl?: string;
      hairstyleImageUrl?: string;
      colorImageUrl?: string;
      hairstyleLabel?: string;
      variations?: number;
      engine?: "free-gradio" | "gemini-image";
    };

    const userImageUrl = body.userImageUrl?.trim();
    const hairstyleImageUrl = body.hairstyleImageUrl?.trim();

    if (!userImageUrl) {
      return NextResponse.json({ error: "Please upload your portrait photograph first." }, { status: 400 });
    }
    if (!hairstyleImageUrl) {
      return NextResponse.json(
        { error: "Please upload or select a hairstyle reference photograph." },
        { status: 400 }
      );
    }

    const variationCount = Math.min(2, Math.max(1, body.variations || 1));

    if (body.engine === "gemini-image") {
      const results: Array<{ variationLabel: string; imageUrl: string; styleApplied: string }> = [];
      for (let v = 0; v < variationCount; v++) {
        const edited = await runOptionalGeminiImageEdit({
          request,
          images: [userImageUrl, hairstyleImageUrl],
          prompt: `Apply the exact hairstyle (shape, length, texture, and volume) from the second reference photograph onto the exact person in the first photograph. Strictly preserve the person's facial identity, eyes, nose, mouth, skin tone, and clothing. Do not generate a different person. Variation ${v + 1}.`,
        });
        results.push({
          variationLabel: variationCount > 1 ? `Hair Variation ${v + 1}` : "Primary Hairstyle Try-On",
          imageUrl: edited,
          styleApplied: body.hairstyleLabel || "Uploaded Hairstyle Reference",
        });
      }
      return NextResponse.json({ results, engineUsed: "gemini-2.5-flash-image" });
    }

    const blendingModes: Array<{
      blending: "Article" | "Alternative_v1" | "Alternative_v2";
      label: string;
    }> = [
      { blending: "Article", label: "Balanced Natural Blend" },
      { blending: "Alternative_v1", label: "Soft Tonal Variation" },
    ];

    const results: Array<{ variationLabel: string; imageUrl: string; styleApplied: string }> = [];
    for (let i = 0; i < variationCount; i++) {
      const cfg = blendingModes[i];
      const out = await runHairstyleTryOn({
        request,
        faceImage: userImageUrl,
        shapeImage: hairstyleImageUrl,
        colorImage: body.colorImageUrl || hairstyleImageUrl,
        blending: cfg.blending,
        poissonIters: 0,
        poissonErosion: 15,
      });
      results.push({
        variationLabel: cfg.label,
        imageUrl: out.resultImageUrl,
        styleApplied: body.hairstyleLabel || "Custom Hairstyle Reference",
      });
    }

    return NextResponse.json({
      results,
      engineUsed: "HairFastGAN (Free ZeroGPU)",
    });
  } catch (err) {
    if (err instanceof TryOnError || err instanceof GeminiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    const msg = err instanceof Error ? err.message : "Hairstyle try-on failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
