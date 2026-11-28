import { NextResponse } from "next/server";
import type { ApiError, ApiErrorCode } from "@agentverse/shared";

/**
 * Response + CORS helpers for /api/v1.
 *
 * Native mobile requests (Expo) send no Origin and are not subject to CORS.
 * The Electron renderer is served from a custom protocol (default
 * app://agentverse), so that origin must be allowed explicitly.
 * Configure with API_ALLOWED_ORIGINS (comma-separated). Auth uses Bearer
 * tokens, never cookies, so credentials are not allowed cross-origin.
 */
function allowedOrigins(): Set<string> {
  const raw = process.env.API_ALLOWED_ORIGINS || "app://agentverse";
  return new Set(
    raw
      .split(",")
      .map((o) => o.trim().replace(/\/$/, ""))
      .filter(Boolean)
  );
}

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin");
  const headers: Record<string, string> = { Vary: "Origin" };
  if (origin && allowedOrigins().has(origin.replace(/\/$/, ""))) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
    headers["Access-Control-Max-Age"] = "600";
  }
  return headers;
}

/**
 * JSON response. Authenticated and write responses are never cached; pass
 * `cacheSeconds` for public read-only content (home, services, posts).
 */
export function apiJson<T>(
  request: Request,
  body: T,
  status = 200,
  cacheSeconds = 0
): NextResponse {
  const cacheControl =
    cacheSeconds > 0
      ? `public, max-age=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 6}`
      : "no-store";
  return NextResponse.json(body, {
    status,
    headers: { ...corsHeaders(request), "Cache-Control": cacheControl },
  });
}

export function apiError(
  request: Request,
  status: number,
  code: ApiErrorCode,
  error: string,
  fieldErrors?: Record<string, string>
): NextResponse {
  return apiJson<ApiError>(request, { error, code, ...(fieldErrors ? { fieldErrors } : {}) }, status);
}

/** Handles CORS preflight. Export as OPTIONS from every /api/v1 route. */
export function apiPreflight(request: Request): NextResponse {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
