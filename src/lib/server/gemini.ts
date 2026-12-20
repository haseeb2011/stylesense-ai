import { GoogleGenAI } from "@google/genai";
import {
  acquireAiConcurrencySlot,
  checkGeminiRateLimit,
  getClientKey,
  releaseAiConcurrencySlot,
  setUpstreamCooldown,
} from "./rate-limit";

// Active free-tier Flash models verified against Google AI Studio
export const FREE_TEXT_VISION_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
] as const;

const MAX_IMAGES_PER_REQUEST = 2;
const MAX_IMAGE_BASE64_BYTES = 4 * 1024 * 1024;
const MAX_PROMPT_CHARS = 6_000;
const MAX_SYSTEM_CHARS = 4_000;
const MAX_OUTPUT_TOKENS = 2_048;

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

export function resolveGeminiApiKey(request?: Request): { key: string | null; isUserSupplied: boolean } {
  const headerKey = request?.headers.get("x-gemini-key")?.trim();
  if (headerKey) return { key: headerKey, isUserSupplied: true };
  const envKey = process.env.GEMINI_API_KEY?.trim();
  return { key: envKey || null, isUserSupplied: false };
}

function parseImageDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const approxBytes = Math.floor((match[2].length * 3) / 4);
  if (approxBytes > MAX_IMAGE_BASE64_BYTES) {
    throw new GeminiError(
      "Uploaded photograph exceeds the 4 MB free-tier request guard. Please upload a smaller image.",
      413,
      "IMAGE_TOO_LARGE"
    );
  }
  return {
    mimeType: match[1] === "image/jpg" ? "image/jpeg" : match[1],
    data: match[2],
  };
}

function extractRetrySeconds(msg: string): number {
  const match = msg.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
  if (match) return Math.max(5, Math.ceil(Number(match[1])));
  return 30;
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
  const { key: apiKey, isUserSupplied } = resolveGeminiApiKey(request);
  if (!apiKey) {
    throw new GeminiError(
      "No Gemini API key is configured. Add GEMINI_API_KEY to your environment variables or enter your free Google AI Studio key in Profile & Settings.",
      400,
      "MISSING_API_KEY"
    );
  }

  if (images.length > MAX_IMAGES_PER_REQUEST) {
    throw new GeminiError(
      `Too many images attached (max ${MAX_IMAGES_PER_REQUEST} per request).`,
      400,
      "TOO_MANY_IMAGES"
    );
  }

  const safeSystem = systemInstruction.slice(0, MAX_SYSTEM_CHARS);
  const safePrompt = prompt.slice(0, MAX_PROMPT_CHARS);

  const clientKey = getClientKey(request);
  const rate = checkGeminiRateLimit(clientKey, !isUserSupplied);
  if (!rate.allowed) {
    throw new GeminiError(
      `Free-tier rate limit guard active (${rate.reason}). Please wait ${rate.retryAfterSeconds}s before sending another AI analysis request.`,
      429,
      "RATE_LIMITED",
      rate.retryAfterSeconds
    );
  }

  const slot = acquireAiConcurrencySlot(clientKey);
  if (!slot.ok) {
    throw new GeminiError(slot.reason || "Too many concurrent requests.", 429, "CONCURRENCY_LIMIT", 5);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    for (const img of images) {
      const parsed = parseImageDataUrl(img);
      if (parsed) {
        parts.push({ inlineData: parsed });
      }
    }
    parts.push({ text: safePrompt });

    let lastErr: unknown = null;
    for (const model of FREE_TEXT_VISION_MODELS) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [{ role: "user", parts }],
          config: {
            systemInstruction: safeSystem,
            responseMimeType: "application/json",
            temperature: 0.6,
            maxOutputTokens: MAX_OUTPUT_TOKENS,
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
        if (/API_KEY_INVALID|API key not valid|401|403|PERMISSION_DENIED/i.test(msg)) {
          throw new GeminiError(
            "Your Gemini API key was rejected by Google AI Studio. Verify the key in Profile & Settings or Vercel environment variables.",
            401,
            "INVALID_API_KEY"
          );
        }
        if (/429|RESOURCE_EXHAUSTED|quota/i.test(msg)) {
          const retryAfter = extractRetrySeconds(msg);
          if (!isUserSupplied) {
            setUpstreamCooldown(retryAfter);
          }
          throw new GeminiError(
            `Google Gemini free-tier quota or RPM limit was temporarily reached. Please wait ${retryAfter}s and try again.`,
            429,
            "UPSTREAM_RATE_LIMIT",
            retryAfter
          );
        }
        continue;
      }
    }

    const errMsg = lastErr instanceof Error ? lastErr.message : "Gemini request failed.";
    throw new GeminiError(`AI analysis failed: ${errMsg}`, 502, "GEMINI_UPSTREAM_ERROR");
  } finally {
    releaseAiConcurrencySlot(clientKey);
  }
}

export async function describeGarmentOptional(
  request: Request,
  garmentDataUrl: string,
  userHint?: string
): Promise<string> {
  if (userHint && userHint.trim().length > 4) {
    return userHint.trim().slice(0, 120);
  }
  const { key: apiKey, isUserSupplied } = resolveGeminiApiKey(request);
  if (!apiKey) {
    return "tailored fashion garment";
  }
  try {
    const parsed = parseImageDataUrl(garmentDataUrl);
    if (!parsed) return "tailored fashion garment";

    const rate = checkGeminiRateLimit(`caption:${getClientKey(request)}`, !isUserSupplied);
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
      config: {
        maxOutputTokens: 64,
        temperature: 0.3,
      },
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
  const { key: apiKey, isUserSupplied } = resolveGeminiApiKey(request);
  if (!apiKey) {
    throw new GeminiError("Missing Gemini API key for Gemini Image Editing mode.", 400, "MISSING_API_KEY");
  }

  // Strict free-tier guard: never invoke billed-only image generation models on the shared server key
  if (!isUserSupplied) {
    throw new GeminiError(
      "The shared server Gemini key is guarded strictly for free-tier Flash models. Please use the Free Try-On Engine (IDM-VTON / HairFastGAN) in Profile & Settings, or provide your own billed Google AI Studio key.",
      403,
      "FREE_TIER_GUARD"
    );
  }

  const clientKey = getClientKey(request);
  const rate = checkGeminiRateLimit(clientKey, false);
  if (!rate.allowed) {
    throw new GeminiError(
      `Rate limit reached. Please wait ${rate.retryAfterSeconds}s before trying again.`,
      429,
      "RATE_LIMITED",
      rate.retryAfterSeconds
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  for (const img of images.slice(0, 3)) {
    const parsed = parseImageDataUrl(img);
    if (parsed) parts.push({ inlineData: parsed });
  }
  parts.push({ text: prompt.slice(0, MAX_PROMPT_CHARS) });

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
