import { NextResponse } from "next/server";
import { corsHeaders, isAllowedOrigin, preflight } from "@/lib/video/cors";
import { requireVideoUser } from "@/lib/video/session";
import { markDoneSeen } from "@/lib/video/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(request: Request) {
  return preflight(request);
}

/** POST /api/video/jobs/seen — clears the "new video ready" badge */
export async function POST(request: Request) {
  const headers = corsHeaders(request);
  if (!isAllowedOrigin(request)) return NextResponse.json({ error: "Origin not allowed" }, { status: 403, headers });
  const user = await requireVideoUser(headers);
  if (user instanceof NextResponse) return user;
  const marked = await markDoneSeen(user.id);
  return NextResponse.json({ marked }, { headers });
}
