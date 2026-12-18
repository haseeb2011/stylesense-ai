import { NextResponse } from "next/server";
import { GeminiError, generateGeminiJson } from "@/lib/server/gemini";
import { BudgetTier, SkincareProductItem } from "@/types/stylesense";

interface SkincareAiResponse {
  disclaimer: string;
  cosmeticObservations: string[];
  morningRoutine: SkincareProductItem[];
  eveningRoutine: SkincareProductItem[];
  cleanserRecommendation: SkincareProductItem;
  moisturizerRecommendation: SkincareProductItem;
  sunscreenRecommendation: SkincareProductItem;
  ingredientGlossary: { ingredient: string; benefit: string; caution: string }[];
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      photoDataUrl?: string;
      concerns?: string[];
      skinTypePreference?: string;
      budget?: BudgetTier;
      previousNotes?: string;
    };

    if (!body.photoDataUrl && (!body.concerns || body.concerns.length === 0)) {
      return NextResponse.json(
        { error: "Please upload a facial photograph or select at least one skin concern to analyze." },
        { status: 400 }
      );
    }

    const images = body.photoDataUrl ? [body.photoDataUrl] : [];

    const systemInstruction = `You are StyleSense AI's cosmetic skincare educator.
CRITICAL SAFETY & SCOPE RULE:
- Clearly distinguish cosmetic appearance observations from medical dermatology. Never diagnose medical skin diseases, prescribe drugs, or claim clinical diagnoses.
- Explicitly note in "disclaimer" that this is cosmetic skincare guidance only, not a medical diagnosis, and recommend consulting a board-certified dermatologist for medical skin conditions.
Return strict JSON matching:
{
  "disclaimer": "Clear cosmetic vs medical distinction disclaimer",
  "cosmeticObservations": ["3-5 objective cosmetic surface/appearance observations (hydration look, visible T-zone shine, tone evenness, texture notes)"],
  "morningRoutine": [
    { "step": "1. Cleanse", "productType": "Gentle Gel Cleanser", "name": "Suggested product archetype/formula", "keyIngredients": ["Glycerin", "Panthenol"], "whyItFits": "Reason", "estimatedPrice": "\$14 - \$22" }
  ],
  "eveningRoutine": [
    { "step": "1. Cleanse", "productType": "Hydrating Cleanser", "name": "Suggested product archetype/formula", "keyIngredients": ["Ceramides"], "whyItFits": "Reason", "estimatedPrice": "\$14 - \$22" }
  ],
  "cleanserRecommendation": { "step": "Cleanser", "productType": "string", "name": "string", "keyIngredients": ["string"], "whyItFits": "string", "estimatedPrice": "string" },
  "moisturizerRecommendation": { "step": "Moisturizer", "productType": "string", "name": "string", "keyIngredients": ["string"], "whyItFits": "string", "estimatedPrice": "string" },
  "sunscreenRecommendation": { "step": "Sunscreen", "productType": "Broad-Spectrum SPF 30-50", "name": "string", "keyIngredients": ["string"], "whyItFits": "string", "estimatedPrice": "string" },
  "ingredientGlossary": [
    { "ingredient": "Niacinamide", "benefit": "Helps balance visible oil and uneven tone", "caution": "Introduce gradually if sensitive; 2-5% is gentle" }
  ]
}`;

    const prompt = `Analyze cosmetic skincare preferences and photograph:
- Facial photo uploaded: ${images.length > 0 ? "Yes — inspect visible surface radiance, hydration appearance, and T-zone/cheek balance purely cosmetically." : "No"}
- Reported skin concerns: ${(body.concerns || []).join(", ") || "General maintenance"}
- Skin type / preference: ${body.skinTypePreference || "Balanced / Combination"}
- Budget preference: ${body.budget || "mid-range"}
- Previous skincare tracking context: ${body.previousNotes || "First assessment"}`;

    const result = await generateGeminiJson<SkincareAiResponse>({
      request,
      systemInstruction,
      prompt,
      images,
    });

    return NextResponse.json({
      ...result.data,
      modelUsed: result.modelUsed,
      rateLimit: {
        remainingMinute: result.remainingMinute,
        remainingDay: result.remainingDay,
      },
    });
  } catch (err) {
    if (err instanceof GeminiError) {
      return NextResponse.json(
        { error: err.message, code: err.code, retryAfterSeconds: err.retryAfterSeconds },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: "Skincare analysis failed." }, { status: 500 });
  }
}
