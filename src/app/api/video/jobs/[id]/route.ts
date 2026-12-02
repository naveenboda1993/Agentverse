import { NextResponse } from "next/server";
import { siteConfig } from "@/lib/site";
import { corsHeaders, preflight } from "@/lib/video/cors";
import { requireVideoUser } from "@/lib/video/session";
import { getJob, publicJob } from "@/lib/video/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/;

export function OPTIONS(request: Request) {
  return preflight(request);
}

/** GET /api/video/jobs/<id> — only the owner (or an admin) */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const headers = { ...corsHeaders(request), "Cache-Control": "no-store" };
  const user = await requireVideoUser(headers);
  if (user instanceof NextResponse) return user;

  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404, headers });
  const job = await getJob(id);
  if (!job || (job.user_id !== user.id && user.role !== "admin")) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers });
  }
  return NextResponse.json(publicJob(job, siteConfig.url.replace(/\/+$/, "")), { headers });
}
