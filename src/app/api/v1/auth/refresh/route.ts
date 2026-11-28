import { refreshRequestSchema, type RefreshResponse } from "@agentverse/shared";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { apiError, apiJson, apiPreflight, readJson } from "@/lib/api/http";
import { rotateRefreshToken } from "@/lib/api/tokens";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/**
 * POST /api/v1/auth/refresh — exchange a refresh token for a new token pair.
 * Always store the new refresh token: the one sent here stops working.
 */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!rateLimit(`api-refresh:${ip}`, 60, 60_000)) {
    return apiError(request, 429, "rate_limited", "Too many requests. Please wait a minute.");
  }

  const parsed = refreshRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return apiError(request, 400, "bad_request", "A refresh token is required.");
  }

  const result = await rotateRefreshToken(parsed.data.refreshToken, {
    userAgent: request.headers.get("user-agent"),
    ip,
  });
  if (!result.ok) {
    return result.reason === "reused"
      ? apiError(request, 401, "token_reused", "This session has ended. Please sign in again.")
      : apiError(request, 401, "unauthorized", "Your session has expired. Please sign in again.");
  }

  return apiJson<RefreshResponse>(request, result.tokens);
}
