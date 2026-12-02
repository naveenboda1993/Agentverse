import { NextResponse } from "next/server";
import { corsHeaders, preflight } from "@/lib/video/cors";
import { requireVideoUser } from "@/lib/video/session";
import { siteConfig } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(request: Request) {
  return preflight(request);
}

/** GET /api/video/me -> { user } or 401 { loginUrl } */
export async function GET(request: Request) {
  const headers = { ...corsHeaders(request), "Cache-Control": "no-store" };
  const user = await requireVideoUser(headers);
  if (user instanceof NextResponse) {
    const body = await user.json();
    return NextResponse.json(
      { ...body, loginUrl: `${siteConfig.url.replace(/\/+$/, "")}/admin/login` },
      { status: user.status, headers }
    );
  }
  return NextResponse.json({ user: { name: user.name, email: user.email, role: user.role } }, { headers });
}
