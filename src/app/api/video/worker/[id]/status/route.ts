import { NextResponse } from "next/server";
import { z } from "zod";
import { execute } from "@/lib/db";
import { requireWorker, UUID } from "@/lib/video/worker-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  claimToken: z.string().regex(UUID),
  status: z.enum(["running", "failed"]).default("running"),
  step: z.enum(["script", "prompts", "render", "qa", "assemble"]).optional(),
  message: z.string().trim().max(250).optional(),
  error: z.string().max(2000).optional(),
});

/**
 * POST /api/video/worker/<id>/status  (Authorization: Bearer WORKER_SECRET)
 * { claimToken, status?: "running"|"failed", step?, message?, error? }
 * Progress updates also keep the job from being marked "interrupted".
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireWorker(request);
  if (denied) return denied;
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
  }
  const b = parsed.data;

  const failed = b.status === "failed";
  const res = await execute(
    `UPDATE video_jobs
        SET status = ?, step = COALESCE(?, step), message = ?, error = COALESCE(?, error)
      WHERE id = ? AND claim_token = ? AND status = 'running'`,
    [
      b.status,
      b.step ?? null,
      b.message ?? (failed ? "Video generation failed. Please try again." : "Working on your video…"),
      b.error ?? null,
      id,
      b.claimToken,
    ]
  );
  if (!res.affectedRows) {
    return NextResponse.json({ error: "Job not found, not running, or claimed by another worker" }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
