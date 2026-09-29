const hits = new Map<string, { count: number; resetAt: number }>();

let lastCleanup = Date.now();
const CLEANUP_INTERVAL = 5 * 60 * 1000; // 5 min
// Hard cap so a flood of distinct keys cannot exhaust memory.
const MAX_KEYS = 50_000;

function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  for (const [key, entry] of hits) {
    if (entry.resetAt < now) hits.delete(key);
  }
}

/**
 * Simple in-memory fixed-window rate limiter. Pair it with getClientIp()
 * (src/lib/client-ip.ts) so callers cannot dodge limits by forging
 * X-Forwarded-For.
 * Works for single-process deployments. For multi-process / serverless,
 * swap the Map with Redis or Upstash.
 *
 * @returns true if the request is allowed, false if rate limited
 */
export function rateLimit(key: string, limit = 10, windowMs = 60000): boolean {
  cleanup();
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    if (!entry && hits.size >= MAX_KEYS) {
      lastCleanup = 0;
      cleanup();
      if (hits.size >= MAX_KEYS) return false;
    }
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  if (entry.count > limit) return false;
  return true;
}

/** Returns the number of active entries (useful for monitoring). */
export function rateLimitStats(): { keys: number; memoryBytes: number } {
  let bytes = 0;
  for (const [k, v] of hits) {
    bytes += k.length * 2 + 24; // rough estimate
    void v;
  }
  return { keys: hits.size, memoryBytes: bytes };
}
