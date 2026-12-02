import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { corsHeaders, isAllowedOrigin, preflight } from "@/lib/video/cors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(request: Request) {
  return preflight(request);
}

export async function POST(request: Request) {
  const headers = corsHeaders(request);
  if (!isAllowedOrigin(request)) return NextResponse.json({ error: "Origin not allowed" }, { status: 403, headers });
  await destroySession();
  return NextResponse.json({ success: true }, { headers });
}
