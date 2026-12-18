import { NextResponse } from "next/server";
import { resolveGeminiApiKey } from "@/lib/server/gemini";
import { getClientKey, peekGeminiRateLimit } from "@/lib/server/rate-limit";

export async function GET(request: Request) {
  const hasServerGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasEffectiveGemini = Boolean(resolveGeminiApiKey(request));
  const hasHfToken = Boolean(process.env.HF_TOKEN?.trim() || request.headers.get("x-hf-token")?.trim());
  const rateLimit = peekGeminiRateLimit(getClientKey(request));

  return NextResponse.json({
    ok: true,
    geminiConfigured: hasEffectiveGemini,
    serverGeminiConfigured: hasServerGemini,
    hfTokenConfigured: hasHfToken,
    rateLimit,
  });
}
