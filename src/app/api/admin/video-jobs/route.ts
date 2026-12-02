import { NextResponse } from "next/server";
import { requireApiAdmin, ROLES } from "@/lib/admin";
import { listJobsForAdmin } from "@/lib/video/jobs";

export const dynamic = "force-dynamic";

/** GET /api/admin/video-jobs?status=pending|queued|running|done|failed|all */
export async function GET(request: Request) {
  const auth = await requireApiAdmin(ROLES.admin);
  if (auth instanceof NextResponse) return auth;
  const status = new URL(request.url).searchParams.get("status") || "all";
  const jobs = await listJobsForAdmin(status);
  return NextResponse.json({ jobs });
}
