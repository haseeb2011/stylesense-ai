import { GoogleGenAI } from "@google/genai";
import { checkGeminiRateLimit, getClientKey } from "./rate-limit";

const FREE_TEXT_VISION_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-3-flash-preview",
];

export class GeminiError extends Error {
  status: number;
  code: string;
  retryAfterSeconds?: number;

  constructor(message: string, status = 500, code = "GEMINI_ERROR", retryAfterSeconds?: number) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function resolveGeminiApiKey(request?: Request): string | null {
  const headerKey = request?.headers.get("x-gemini-key")?.trim();
  if (headerKey) return headerKey;
  const envKey = process.env.GEMINI_API_KEY?.trim();
  return envKey || null;
}

function parseImageDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

export async function generateGeminiJson<T>({
  request,
  systemInstruction,
  prompt,
  images = [],
}: {
  request: Request;
  systemInstruction: string;
  prompt: string;
  images?: string[];
}): Promise<{ data: T; modelUsed: string; remainingMinute: number; remainingDay: number }> {
  const apiKey = resolveGeminiApiKey(request);
  if (!apiKey) {
    throw new GeminiError(
      "No Gemini API key is configured. Add GEMINI_API_KEY to your environment variables or enter your free Google AI Studio key in Profile & Settings.",
      400,
      "MISSING_API_KEY"
    );
  }

  const rate = checkGeminiRateLimit(getClientKey(request));
  if (!rate.allowed) {
    throw new GeminiError(
      `Free-tier rate limit reached. Please wait ${rate.retryAfterSeconds}s before sending another AI analysis request.`,
      429,
      "RATE_LIMITED",
      rate.retryAfterSeconds
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  for (const img of images) {
    const parsed = parseImageDataUrl(img);
    if (parsed) {
      parts.push({ inlineData: parsed });
    }
  }
  parts.push({ text: prompt });

  let lastErr: unknown = null;
  for (const model of FREE_TEXT_VISION_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          temperature: 0.6,
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        throw new Error(`Empty response from ${model}`);
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      const parsedJson = JSON.parse(cleaned) as T;
      return {
        data: parsedJson,
        modelUsed: model,
        remainingMinute: rate.remainingMinute,
        remainingDay: rate.remainingDay,
      };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      // If auth key is invalid, fail immediately instead of retrying other models
      if (/API_KEY_INVALID|API key not valid|401|403/i.test(msg)) {
        throw new GeminiError(
          "Your Gemini API key was rejected by Google AI Studio. Verify the key in Profile & Settings or Vercel env.",
          401,
          "INVALID_API_KEY"
        );
      }
      // On 429 from upstream, surface clean rate limit if all models exhaust
      continue;
    }
  }

  const errMsg = lastErr instanceof Error ? lastErr.message : "Gemini request failed.";
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(errMsg)) {
    throw new GeminiError(
      "Google Gemini free-tier quota or RPM limit was temporarily exceeded. Please wait ~30 seconds and try again.",
      429,
      "UPSTREAM_RATE_LIMIT",
      30
    );
  }
  throw new GeminiError(`AI analysis failed: ${errMsg}`, 502, "GEMINI_UPSTREAM_ERROR");
}

export async function describeGarmentOptional(
  request: Request,
  garmentDataUrl: string,
  userHint?: string
): Promise<string> {
  if (userHint && userHint.trim().length > 4) {
    return userHint.trim();
  }
  const apiKey = resolveGeminiApiKey(request);
  if (!apiKey) {
    return "tailored fashion garment";
  }
  try {
    const parsed = parseImageDataUrl(garmentDataUrl);
    if (!parsed) return "tailored fashion garment";
    const rate = checkGeminiRateLimit(`caption:${getClientKey(request)}`);
    if (!rate.allowed) return "tailored fashion garment";

    const ai = new GoogleGenAI({ apiKey });
    const res = await ai.models.generateContent({
      model: FREE_TEXT_VISION_MODELS[0],
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: parsed },
            {
              text: "Describe this clothing garment concisely in 5 to 10 words for a virtual try-on model (include color, garment type, and fabric/sleeve style). Output plain text only.",
            },
          ],
        },
      ],
    });
    const text = res.text?.trim();
    return text && text.length > 2 ? text.slice(0, 120) : "tailored fashion garment";
  } catch {
    return "tailored fashion garment";
  }
}

export async function runOptionalGeminiImageEdit({
  request,
  prompt,
  images,
}: {
  request: Request;
  prompt: string;
  images: string[];
}): Promise<string> {
  const apiKey = resolveGeminiApiKey(request);
  if (!apiKey) {
    throw new GeminiError("Missing Gemini API key for Gemini Image Editing mode.", 400, "MISSING_API_KEY");
  }
  const ai = new GoogleGenAI({ apiKey });
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  for (const img of images) {
    const parsed = parseImageDataUrl(img);
    if (parsed) parts.push({ inlineData: parsed });
  }
  parts.push({ text: prompt });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: [{ role: "user", parts }],
      config: {
        responseModalities: ["IMAGE", "TEXT"],
      },
    });
    const candidates = response.candidates || [];
    for (const candidate of candidates) {
      for (const part of candidate.content?.parts || []) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType || "image/png";
          return `data:${mime};base64,${part.inlineData.data}`;
        }
      }
    }
    throw new GeminiError(
      "Gemini image model did not return an image. Switch to the Free Gradio Try-On engine in Profile & Settings.",
      502,
      "NO_IMAGE_RETURNED"
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/limit:\s*0|billing|free tier|quota|RESOURCE_EXHAUSTED/i.test(msg)) {
      throw new GeminiError(
        "Gemini native image generation requires a billing-enabled Google AI Studio key. Switch to the Free Try-On Engine (IDM-VTON / HairFastGAN) in Profile & Settings.",
        402,
        "GEMINI_IMAGE_PAID_ONLY"
      );
    }
    throw err instanceof GeminiError ? err : new GeminiError(msg, 502, "GEMINI_IMAGE_ERROR");
  }
}
