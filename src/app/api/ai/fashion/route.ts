import { NextResponse } from "next/server";
import { GeminiError, generateGeminiJson } from "@/lib/server/gemini";
import { FashionOutfitRecommendation, UserProfile } from "@/types/stylesense";

interface FashionAiResponse {
  personalNote: string;
  outfits: FashionOutfitRecommendation[];
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      profile?: Partial<UserProfile>;
      portraitDataUrl?: string;
      category?: string;
      style?: string;
      occasion?: string;
      budget?: string;
      colors?: string[];
    };

    const profile = body.profile || {};
    const images = body.portraitDataUrl ? [body.portraitDataUrl] : [];

    const systemInstruction = `You are StyleSense AI, a luxury editorial fashion stylist serving men, women, and all gender presentations.
Return strict JSON matching:
{
  "personalNote": "2-sentence tailored wardrobe direction based on user preferences and photo if provided",
  "outfits": [
    {
      "id": "unique-slug",
      "title": "Editorial outfit title",
      "category": "string",
      "style": "string",
      "occasion": "string",
      "budgetTier": "string",
      "palette": ["Color 1", "Color 2", "Color 3"],
      "summary": "Why this outfit works",
      "pieces": [
        { "slot": "Outerwear / Top / Bottom", "item": "Specific garment", "fabric": "Material", "color": "Shade", "fitNotes": "Silhouette advice" }
      ],
      "stylingNotes": "How to wear and balance proportions",
      "footwearAndAccessories": "Shoes, bag, jewelry/watch pairing"
    }
  ]
}
Provide exactly 4 distinct, thoughtful outfit combinations tailored to the requested presentation, style, occasion, budget, and colors.`;

    const prompt = `User profile:
- Gender presentation: ${profile.genderPresentation || "all"}
- Age range: ${profile.ageRange || "25-34"}
- Preferred styles: ${(profile.preferredClothingStyles || []).join(", ") || "Minimalist Editorial"}
- Preferred colors: ${(body.colors?.length ? body.colors : profile.preferredColors || ["Warm Ivory", "Charcoal", "Camel"]).join(", ")}
- Styling goals: ${(profile.stylingGoals || []).join(", ") || "Cohesive, flattering wardrobe"}

Studio Filters:
- Category: ${body.category || "All"}
- Selected Style: ${body.style || "Minimalist Editorial"}
- Occasion: ${body.occasion || "Daily Editorial"}
- Budget Tier: ${body.budget || profile.budgetPreference || "mid-range"}
- Portrait provided: ${images.length > 0 ? "Yes — inspect proportions, undertone, and styling harmony from the uploaded photograph." : "No"}`;

    const result = await generateGeminiJson<FashionAiResponse>({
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
    return NextResponse.json({ error: "Failed to generate fashion recommendations." }, { status: 500 });
  }
}
