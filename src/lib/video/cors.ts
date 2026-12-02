import { NextResponse } from "next/server";

/**
 * Browser access to /api/video from video.agentverseai.in.
 * Requests carry the AgentVerse session cookie (credentials: "include"),
 * so only the listed origins are allowed and credentials are enabled.
 */
function allowedOrigins(): string[] {
  return (process.env.VIDEO_ALLOWED_ORIGINS || "https://video.agentverseai.in")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // same-origin navigations / server-to-server (auth still required)
  if (origin === new URL(request.url).origin) return true;
  return allowedOrigins().includes(origin);
}

export function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin");
  const headers: Record<string, string> = { Vary: "Origin" };
  if (origin && allowedOrigins().includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Credentials"] = "true";
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "600";
  }
  return headers;
}

export function preflight(request: Request) {
  if (!isAllowedOrigin(request)) return new NextResponse(null, { status: 403 });
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}
