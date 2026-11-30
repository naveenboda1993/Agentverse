import { NextResponse } from "next/server";
import { corsHeaders, preflight } from "@/lib/video/cors";
import { getJob } from "@/lib/video/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/;

export function OPTIONS(request: Request) {
  return preflight(request);
}

/** GET /api/video/jobs/<id> -> { status, step, message, videoUrl? } */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const headers = { ...corsHeaders(request), "Cache-Control": "no-store" };
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404, headers });

  const job = await getJob(id);
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404, headers });

  const site = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/+$/, "");
  return NextResponse.json(
    {
      status: job.status,
      step: job.step,
      message: job.message,
      seed: job.seed,
      videoUrl: job.status === "done" && job.video_file ? `${site}/api/video/files/${job.video_file}` : null,
    },
    { headers }
  );
}
