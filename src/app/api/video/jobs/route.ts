import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { siteConfig } from "@/lib/site";
import { corsHeaders, isAllowedOrigin, preflight } from "@/lib/video/cors";
import { requireVideoUser } from "@/lib/video/session";
import {
  createJob,
  listJobsForUser,
  maxOpenJobsPerUser,
  openJobsForUser,
  publicJob,
  videoRequestSchema,
} from "@/lib/video/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(request: Request) {
  return preflight(request);
}

/** GET /api/video/jobs -> { jobs: [...], newCount } — the signed-in user's own videos */
export async function GET(request: Request) {
  const headers = { ...corsHeaders(request), "Cache-Control": "no-store" };
  const user = await requireVideoUser(headers);
  if (user instanceof NextResponse) return user;

  const site = siteConfig.url.replace(/\/+$/, "");
  const jobs = (await listJobsForUser(user.id)).map((j) => publicJob(j, site));
  return NextResponse.json({ jobs, newCount: jobs.filter((j) => j.isNew).length }, { headers });
}

/** POST /api/video/jobs { prompt, duration, ratio, style, voice, title?, subtitle? } -> { jobId } */
export async function POST(request: Request) {
  const headers = corsHeaders(request);
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Origin not allowed" }, { status: 403, headers });
  }
  const user = await requireVideoUser(headers);
  if (user instanceof NextResponse) return user;

  const perHour = Number(process.env.VIDEO_JOBS_PER_HOUR || 5);
  if (!rateLimit(`video:user:${user.id}`, perHour, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: "You've reached the hourly limit. Please try again later." },
      { status: 429, headers }
    );
  }
  if ((await openJobsForUser(user.id)) >= maxOpenJobsPerUser()) {
    return NextResponse.json(
      { error: "You already have several videos in progress. Please wait for them to finish." },
      { status: 429, headers }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400, headers });
  }
  const parsed = videoRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400, headers });
  }

  try {
    const jobId = await createJob(parsed.data, user.id, getClientIp(request));
    return NextResponse.json({ jobId }, { status: 202, headers });
  } catch (err) {
    console.error("[video] create job failed:", err);
    return NextResponse.json({ error: "Could not save your request." }, { status: 500, headers });
  }
}
