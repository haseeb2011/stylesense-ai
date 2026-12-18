interface RateLimitBucket {
  timestamps: number[];
  dailyCount: number;
  dayKey: string;
}

const buckets = new Map<string, RateLimitBucket>();

// Conservative free-tier defaults for Gemini Flash (10 RPM / 450 RPD soft cap per deployment instance)
const MAX_RPM = 10;
const WINDOW_MS = 60_000;
const MAX_DAILY = 450;

export interface RateLimitResult {
  allowed: boolean;
  remainingMinute: number;
  remainingDay: number;
  retryAfterSeconds: number;
}

function getDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function checkGeminiRateLimit(clientKey: string): RateLimitResult {
  const now = Date.now();
  const dayKey = getDayKey();
  let bucket = buckets.get(clientKey);

  if (!bucket) {
    bucket = { timestamps: [], dailyCount: 0, dayKey };
    buckets.set(clientKey, bucket);
  }

  if (bucket.dayKey !== dayKey) {
    bucket.dayKey = dayKey;
    bucket.dailyCount = 0;
  }

  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < WINDOW_MS);

  if (bucket.dailyCount >= MAX_DAILY) {
    return {
      allowed: false,
      remainingMinute: 0,
      remainingDay: 0,
      retryAfterSeconds: 3600,
    };
  }

  if (bucket.timestamps.length >= MAX_RPM) {
    const oldest = bucket.timestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    return {
      allowed: false,
      remainingMinute: 0,
      remainingDay: Math.max(0, MAX_DAILY - bucket.dailyCount),
      retryAfterSeconds,
    };
  }

  bucket.timestamps.push(now);
  bucket.dailyCount += 1;

  return {
    allowed: true,
    remainingMinute: Math.max(0, MAX_RPM - bucket.timestamps.length),
    remainingDay: Math.max(0, MAX_DAILY - bucket.dailyCount),
    retryAfterSeconds: 0,
  };
}

export function peekGeminiRateLimit(clientKey: string): RateLimitResult {
  const now = Date.now();
  const dayKey = getDayKey();
  const bucket = buckets.get(clientKey);
  if (!bucket) {
    return {
      allowed: true,
      remainingMinute: MAX_RPM,
      remainingDay: MAX_DAILY,
      retryAfterSeconds: 0,
    };
  }
  const active = bucket.timestamps.filter((ts) => now - ts < WINDOW_MS);
  const daily = bucket.dayKey === dayKey ? bucket.dailyCount : 0;
  const retryAfterSeconds =
    active.length >= MAX_RPM
      ? Math.max(1, Math.ceil((WINDOW_MS - (now - active[0])) / 1000))
      : 0;

  return {
    allowed: active.length < MAX_RPM && daily < MAX_DAILY,
    remainingMinute: Math.max(0, MAX_RPM - active.length),
    remainingDay: Math.max(0, MAX_DAILY - daily),
    retryAfterSeconds,
  };
}

export function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0]?.trim() : "local";
  return ip || "local";
}
