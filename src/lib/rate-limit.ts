const hits = new Map<string, { count: number; resetAt: number }>();

let lastCleanup = Date.now();
const CLEANUP_INTERVAL = 5 * 60 * 1000; // 5 min

function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  for (const [key, entry] of hits) {
    if (entry.resetAt < now) hits.delete(key);
  }
}

/**
 * Simple in-memory sliding-window rate limiter.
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
