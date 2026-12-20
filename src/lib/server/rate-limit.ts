interface RateLimitBucket {
  timestamps: number[];
  dailyCount: number;
  dayKey: string;
}

const clientBuckets = new Map<string, RateLimitBucket>();
const globalBucket: RateLimitBucket = {
  timestamps: [],
  dailyCount: 0,
  dayKey: new Date().toISOString().slice(0, 10),
};

const clientInFlight = new Map<string, number>();
let globalInFlight = 0;
let upstreamCooldownUntil = 0;

// Free-tier protective caps (aligned with Gemini Flash-Lite free tier: <= 15 RPM)
export const FREE_TIER_LIMITS = {
  clientRpm: 8,
  clientRpd: 120,
  globalRpm: 12,
  globalRpd: 450,
  maxClientConcurrent: 2,
  maxGlobalConcurrent: 6,
  windowMs: 60_000,
} as const;

export interface RateLimitResult {
  allowed: boolean;
  reason?: "COOLDOWN" | "CONCURRENCY" | "CLIENT_RPM" | "CLIENT_RPD" | "GLOBAL_RPM" | "GLOBAL_RPD";
  remainingMinute: number;
  remainingDay: number;
  retryAfterSeconds: number;
}

function getDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function refreshBucket(bucket: RateLimitBucket, now: number, dayKey: string): void {
  if (bucket.dayKey !== dayKey) {
    bucket.dayKey = dayKey;
    bucket.dailyCount = 0;
  }
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < FREE_TIER_LIMITS.windowMs);
}

export function setUpstreamCooldown(seconds = 30): void {
  const clamped = Math.min(120, Math.max(5, Math.ceil(seconds)));
  const target = Date.now() + clamped * 1000;
  if (target > upstreamCooldownUntil) {
    upstreamCooldownUntil = target;
  }
}

export function getCooldownSeconds(): number {
  const diff = upstreamCooldownUntil - Date.now();
  return diff > 0 ? Math.ceil(diff / 1000) : 0;
}

export function acquireAiConcurrencySlot(clientKey: string): { ok: boolean; reason?: string } {
  const activeClient = clientInFlight.get(clientKey) || 0;
  if (activeClient >= FREE_TIER_LIMITS.maxClientConcurrent) {
    return {
      ok: false,
      reason: "Too many simultaneous AI requests from your session. Please wait for the current one to finish.",
    };
  }
  if (globalInFlight >= FREE_TIER_LIMITS.maxGlobalConcurrent) {
    return {
      ok: false,
      reason: "Studio AI queue is currently at capacity. Please retry in a few seconds.",
    };
  }
  clientInFlight.set(clientKey, activeClient + 1);
  globalInFlight += 1;
  return { ok: true };
}

export function releaseAiConcurrencySlot(clientKey: string): void {
  const activeClient = clientInFlight.get(clientKey) || 0;
  if (activeClient <= 1) clientInFlight.delete(clientKey);
  else clientInFlight.set(clientKey, activeClient - 1);
  globalInFlight = Math.max(0, globalInFlight - 1);
}

export function checkGeminiRateLimit(clientKey: string, enforceGlobal = true): RateLimitResult {
  const now = Date.now();
  const dayKey = getDayKey();

  const cooldown = getCooldownSeconds();
  if (cooldown > 0) {
    return {
      allowed: false,
      reason: "COOLDOWN",
      remainingMinute: 0,
      remainingDay: Math.max(0, FREE_TIER_LIMITS.globalRpd - globalBucket.dailyCount),
      retryAfterSeconds: cooldown,
    };
  }

  let bucket = clientBuckets.get(clientKey);
  if (!bucket) {
    bucket = { timestamps: [], dailyCount: 0, dayKey };
    clientBuckets.set(clientKey, bucket);
  }

  refreshBucket(bucket, now, dayKey);
  refreshBucket(globalBucket, now, dayKey);

  if (bucket.dailyCount >= FREE_TIER_LIMITS.clientRpd) {
    return {
      allowed: false,
      reason: "CLIENT_RPD",
      remainingMinute: 0,
      remainingDay: 0,
      retryAfterSeconds: 3600,
    };
  }

  if (bucket.timestamps.length >= FREE_TIER_LIMITS.clientRpm) {
    const oldest = bucket.timestamps[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((FREE_TIER_LIMITS.windowMs - (now - oldest)) / 1000)
    );
    return {
      allowed: false,
      reason: "CLIENT_RPM",
      remainingMinute: 0,
      remainingDay: Math.max(0, FREE_TIER_LIMITS.clientRpd - bucket.dailyCount),
      retryAfterSeconds,
    };
  }

  if (enforceGlobal) {
    if (globalBucket.dailyCount >= FREE_TIER_LIMITS.globalRpd) {
      return {
        allowed: false,
        reason: "GLOBAL_RPD",
        remainingMinute: 0,
        remainingDay: 0,
        retryAfterSeconds: 3600,
      };
    }

    if (globalBucket.timestamps.length >= FREE_TIER_LIMITS.globalRpm) {
      const oldest = globalBucket.timestamps[0];
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((FREE_TIER_LIMITS.windowMs - (now - oldest)) / 1000)
      );
      return {
        allowed: false,
        reason: "GLOBAL_RPM",
        remainingMinute: 0,
        remainingDay: Math.max(0, FREE_TIER_LIMITS.globalRpd - globalBucket.dailyCount),
        retryAfterSeconds,
      };
    }

    globalBucket.timestamps.push(now);
    globalBucket.dailyCount += 1;
  }

  bucket.timestamps.push(now);
  bucket.dailyCount += 1;

  return {
    allowed: true,
    remainingMinute: Math.max(
      0,
      Math.min(
        FREE_TIER_LIMITS.clientRpm - bucket.timestamps.length,
        FREE_TIER_LIMITS.globalRpm - globalBucket.timestamps.length
      )
    ),
    remainingDay: Math.max(
      0,
      Math.min(
        FREE_TIER_LIMITS.clientRpd - bucket.dailyCount,
        FREE_TIER_LIMITS.globalRpd - globalBucket.dailyCount
      )
    ),
    retryAfterSeconds: 0,
  };
}

export function peekGeminiRateLimit(clientKey: string): RateLimitResult {
  const now = Date.now();
  const dayKey = getDayKey();
  const cooldown = getCooldownSeconds();
  refreshBucket(globalBucket, now, dayKey);

  const bucket = clientBuckets.get(clientKey);
  if (bucket) {
    refreshBucket(bucket, now, dayKey);
  }

  const clientCount = bucket ? bucket.timestamps.length : 0;
  const clientDaily = bucket ? bucket.dailyCount : 0;

  if (cooldown > 0) {
    return {
      allowed: false,
      reason: "COOLDOWN",
      remainingMinute: 0,
      remainingDay: Math.max(0, FREE_TIER_LIMITS.clientRpd - clientDaily),
      retryAfterSeconds: cooldown,
    };
  }

  const clientRetry =
    bucket && clientCount >= FREE_TIER_LIMITS.clientRpm
      ? Math.max(1, Math.ceil((FREE_TIER_LIMITS.windowMs - (now - bucket.timestamps[0])) / 1000))
      : 0;
  const globalRetry =
    globalBucket.timestamps.length >= FREE_TIER_LIMITS.globalRpm
      ? Math.max(
          1,
          Math.ceil((FREE_TIER_LIMITS.windowMs - (now - globalBucket.timestamps[0])) / 1000)
        )
      : 0;

  const remainingMinute = Math.max(
    0,
    Math.min(
      FREE_TIER_LIMITS.clientRpm - clientCount,
      FREE_TIER_LIMITS.globalRpm - globalBucket.timestamps.length
    )
  );
  const remainingDay = Math.max(
    0,
    Math.min(
      FREE_TIER_LIMITS.clientRpd - clientDaily,
      FREE_TIER_LIMITS.globalRpd - globalBucket.dailyCount
    )
  );

  return {
    allowed: remainingMinute > 0 && remainingDay > 0,
    remainingMinute,
    remainingDay,
    retryAfterSeconds: Math.max(clientRetry, globalRetry),
  };
}

export function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0]?.trim() : "local";
  return ip || "local";
}
