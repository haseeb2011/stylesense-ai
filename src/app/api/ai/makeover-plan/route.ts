import { NextResponse } from "next/server";
import { GeminiError, generateGeminiJson } from "@/lib/server/gemini";
import { UserProfile } from "@/types/stylesense";

interface MakeoverPlanResponse {
  conceptTitle: string;
  editorialDirection: string;
  fashionDirection: {
    silhouette: string;
    palette: string[];
    keyGarment: string;
    stylingTip: string;
  };
  hairstyleDirection: {
    cutAndShape: string;
    toneAndFinish: string;
    howItPairsWithOutfit: string;
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      profile?: Partial<UserProfile>;
      portraitDataUrl?: string;
      occasion?: string;
      outfitNotes?: string;
      hairstyleNotes?: string;
    };

    const profile = body.profile || {};
    const images = body.portraitDataUrl ? [body.portraitDataUrl] : [];

    const systemInstruction = `You are StyleSense AI's Complete Makeover Creative Director.
IMPORTANT: Focus exclusively on Fashion + Hairstyle coordination. Do NOT include skincare routines or skin medical claims in this makeover plan (skincare is kept strictly separate).
Return strict JSON matching:
{
  "conceptTitle": "Editorial makeover concept name",
  "editorialDirection": "2-sentence cohesive vision tying outfit and hair together for the occasion",
  "fashionDirection": {
    "silhouette": "Silhouette guidance",
    "palette": ["Color 1", "Color 2", "Color 3"],
    "keyGarment": "Hero garment description",
    "stylingTip": "Proportion & finishing detail"
  },
  "hairstyleDirection": {
    "cutAndShape": "Hairstyle silhouette",
    "toneAndFinish": "Texture & finish",
    "howItPairsWithOutfit": "Why this hairstyle complements the neckline and occasion"
  }
}`;

    const prompt = `Coordinate a Fashion + Hairstyle Makeover:
- Presentation: ${profile.genderPresentation || "all"}
- Occasion: ${body.occasion || "Evening Editorial"}
- Budget: ${profile.budgetPreference || "mid-range"}
- Selected outfit direction: ${body.outfitNotes || "Curated editorial look"}
- Selected hairstyle direction: ${body.hairstyleNotes || "Balanced polished hairstyle"}
- Portrait provided: ${images.length > 0 ? "Yes" : "No"}`;

    const result = await generateGeminiJson<MakeoverPlanResponse>({
      request,
      systemInstruction,
      prompt,
      images,
    });

    return NextResponse.json({
      ...result.data,
      modelUsed: result.modelUsed,
    });
  } catch (err) {
    if (err instanceof GeminiError) {
      return NextResponse.json(
        { error: err.message, code: err.code, retryAfterSeconds: err.retryAfterSeconds },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: "Failed to build makeover plan." }, { status: 500 });
  }
}
