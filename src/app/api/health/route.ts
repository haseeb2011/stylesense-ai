import { NextResponse } from "next/server";
import { FREE_TEXT_VISION_MODELS, resolveGeminiApiKey } from "@/lib/server/gemini";
import { FREE_TIER_LIMITS, getClientKey, peekGeminiRateLimit } from "@/lib/server/rate-limit";

export async function GET(request: Request) {
  const hasServerGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const resolved = resolveGeminiApiKey(request);
  const hasHfToken = Boolean(process.env.HF_TOKEN?.trim() || request.headers.get("x-hf-token")?.trim());
  const rateLimit = peekGeminiRateLimit(getClientKey(request));

  return NextResponse.json({
    ok: true,
    geminiConfigured: Boolean(resolved.key),
    serverGeminiConfigured: hasServerGemini,
    hfTokenConfigured: hasHfToken,
    freeModels: FREE_TEXT_VISION_MODELS,
    limits: {
      clientRpm: FREE_TIER_LIMITS.clientRpm,
      clientRpd: FREE_TIER_LIMITS.clientRpd,
      globalRpm: FREE_TIER_LIMITS.globalRpm,
      globalRpd: FREE_TIER_LIMITS.globalRpd,
    },
    rateLimit,
  });
}
