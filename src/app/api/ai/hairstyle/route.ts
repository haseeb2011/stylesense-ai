import { NextResponse } from "next/server";
import { GeminiError, generateGeminiJson } from "@/lib/server/gemini";
import { HairstyleRecommendation, UserProfile } from "@/types/stylesense";

interface HairstyleAiResponse {
  faceShapeObservation: string;
  recommendations: HairstyleRecommendation[];
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      profile?: Partial<UserProfile>;
      portraitDataUrl?: string;
      presentation?: string;
      length?: string;
      texture?: string;
      maintenance?: string;
    };

    const profile = body.profile || {};
    const images = body.portraitDataUrl ? [body.portraitDataUrl] : [];

    const systemInstruction = `You are StyleSense AI, a master editorial hairstylist and barber serving both men and women.
Return strict JSON matching:
{
  "faceShapeObservation": "2-sentence proportion and hair framing note (from uploaded portrait if provided, otherwise general guidance for selected preferences)",
  "recommendations": [
    {
      "id": "slug",
      "name": "Hairstyle name",
      "forPresentation": "feminine | masculine | androgynous",
      "length": "short | medium | long",
      "texture": "straight | wavy | curly | coily",
      "maintenance": "low | medium | high",
      "faceShapeNotes": "Why this cut balances facial structure",
      "stylingInstructions": "Step-by-step daily styling guidance",
      "productTip": "Specific lightweight product type to ask for or use",
      "colorSuggestion": "Subtle tonal/dimension suggestion"
    }
  ]
}
Provide exactly 4 distinct hairstyle recommendations suited to the requested presentation, length, texture, and maintenance level.`;

    const prompt = `User preferences:
- Gender presentation: ${body.presentation || profile.genderPresentation || "all"}
- Preferred hairstyles: ${(profile.preferredHairstyles || []).join(", ") || "Open to editorial cuts"}
- Length filter: ${body.length || "any"}
- Hair texture: ${body.texture || "wavy"}
- Maintenance level: ${body.maintenance || "medium"}
- Portrait provided: ${images.length > 0 ? "Yes — tailor cuts to visible face proportions, hairline, and jawline." : "No"}`;

    const result = await generateGeminiJson<HairstyleAiResponse>({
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
    return NextResponse.json({ error: "Failed to generate hairstyle recommendations." }, { status: 500 });
  }
}
