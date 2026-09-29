/**
 * Best-effort client IP for rate limiting.
 *
 * The *leftmost* X-Forwarded-For entry is whatever the client sent, so it can
 * be spoofed to dodge rate limits. We instead use:
 *   1. X-Real-IP — set (and overwritten) by the reverse proxy (nginx/LiteSpeed);
 *   2. the *rightmost* X-Forwarded-For entry — appended by the proxy closest
 *      to us, so the client cannot forge it;
 *   3. "unknown" when running without a proxy (local dev).
 *
 * If you run behind more than one proxy (e.g. Cloudflare → nginx), set
 * TRUSTED_PROXY_HOPS to the number of proxies to skip from the right.
 */
export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf && process.env.TRUST_CLOUDFLARE === "true") return cf;

  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const parts = xff
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const hops = Math.max(1, Number(process.env.TRUSTED_PROXY_HOPS || 1));
    const ip = parts[Math.max(0, parts.length - hops)];
    if (ip) return ip;
  }
  return "unknown";
}
