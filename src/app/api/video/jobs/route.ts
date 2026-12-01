import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { corsHeaders, isAllowedOrigin, preflight } from "@/lib/video/cors";
import { createJob, MAX_QUEUE, queueSize, videoRequestSchema } from "@/lib/video/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(request: Request) {
  return preflight(request);
}

/** POST /api/video/jobs  { prompt, duration, ratio, style, voice, title?, subtitle? } -> { jobId } */
export async function POST(request: Request) {
  const headers = corsHeaders(request);
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Origin not allowed" }, { status: 403, headers });
  }

  const ip = getClientIp(request);
  const perHour = Number(process.env.VIDEO_JOBS_PER_HOUR || 5);
  if (!rateLimit(`video:${ip}`, perHour, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: "You've reached the hourly limit. Please try again later." },
      { status: 429, headers }
    );
  }

  try {
    if ((await queueSize()) >= MAX_QUEUE) {
      return NextResponse.json(
        { error: "We're busy right now. Please try again in a few minutes." },
        { status: 503, headers }
      );
    }
  } catch (err) {
    console.error("[video] queue size check failed:", err);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400, headers });
  }

  const parsed = videoRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request" },
      { status: 400, headers }
    );
  }

  try {
    const jobId = await createJob(parsed.data, ip);
    return NextResponse.json({ jobId }, { status: 202, headers });
  } catch (err) {
    console.error("[video] create job failed:", err);
    return NextResponse.json({ error: "Could not start the job." }, { status: 500, headers });
  }
}
