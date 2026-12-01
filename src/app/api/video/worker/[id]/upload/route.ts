import { NextResponse } from "next/server";
import { execute, queryOne } from "@/lib/db";
import { saveVideoFile } from "@/lib/video/jobs";
import { requireWorker, UUID } from "@/lib/video/worker-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function maxBytes(): number {
  return (Number(process.env.VIDEO_MAX_UPLOAD_MB || 300) || 300) * 1024 * 1024;
}

/**
 * POST /api/video/worker/<id>/upload  (Authorization: Bearer WORKER_SECRET)
 * Headers: X-Claim-Token: <token>, Content-Type: video/mp4, optional X-Seed
 * Body: the raw MP4 bytes. Marks the job done.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireWorker(request);
  if (denied) return denied;
  const { id } = await params;
  const claimToken = request.headers.get("x-claim-token") || "";
  if (!UUID.test(id) || !UUID.test(claimToken)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const job = await queryOne<{ status: string }>(
    "SELECT status FROM video_jobs WHERE id = ? AND claim_token = ?",
    [id, claimToken]
  );
  if (!job || job.status !== "running") {
    return NextResponse.json({ error: "Job not found, not running, or claimed by another worker" }, { status: 409 });
  }

  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > maxBytes()) return NextResponse.json({ error: "Video too large" }, { status: 413 });

  const video = Buffer.from(await request.arrayBuffer());
  if (video.length === 0 || video.length > maxBytes()) {
    return NextResponse.json({ error: "Empty or too large video" }, { status: 413 });
  }
  // MP4 files carry "ftyp" at bytes 4–7
  if (video.subarray(4, 8).toString("latin1") !== "ftyp") {
    return NextResponse.json({ error: "Not an MP4 file" }, { status: 415 });
  }

  const seedHeader = request.headers.get("x-seed");
  const seed = seedHeader && /^\d{1,12}$/.test(seedHeader) ? Number(seedHeader) : null;

  const name = await saveVideoFile(id, video);
  await execute(
    `UPDATE video_jobs
        SET status = 'done', step = 'assemble', message = 'Your video is ready.', video_file = ?, seed = ?
      WHERE id = ? AND claim_token = ?`,
    [name, seed, id, claimToken]
  );
  return NextResponse.json({ ok: true, videoFile: name });
}
