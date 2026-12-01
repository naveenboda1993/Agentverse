import { NextResponse } from "next/server";
import { z } from "zod";
import { execute, queryOne } from "@/lib/db";
import { requireWorker } from "@/lib/video/worker-auth";
import { fullPrompt, parseSettings, type VideoRequest } from "@/lib/video/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({ worker: z.string().trim().max(60).optional().default("worker") });

/**
 * POST /api/video/worker/claim  (Authorization: Bearer WORKER_SECRET)  { worker?: "kaggle-t4" }
 * Atomically takes the oldest queued job.
 *   200 { job: { id, claimToken, prompt, userPrompt, settings } }
 *   204 when the queue is empty
 */
export async function POST(request: Request) {
  const denied = requireWorker(request);
  if (denied) return denied;

  let raw: unknown = {};
  try {
    raw = await request.json();
  } catch {
    // empty body is fine
  }
  const { worker } = bodySchema.parse(raw ?? {});

  const token = crypto.randomUUID();
  const res = await execute(
    `UPDATE video_jobs
        SET status = 'running', step = 'render', message = 'Picked up by a render worker…',
            claim_token = ?, worker_name = ?, claimed_at = NOW()
      WHERE status = 'queued'
      ORDER BY created_at ASC
      LIMIT 1`,
    [token, worker]
  );
  if (!res.affectedRows) return new NextResponse(null, { status: 204 });

  const row = await queryOne<{ id: string; prompt: string; settings: string | VideoRequest }>(
    "SELECT id, prompt, settings FROM video_jobs WHERE claim_token = ?",
    [token]
  );
  if (!row) return new NextResponse(null, { status: 204 });

  const settings = parseSettings(row.settings);
  return NextResponse.json({
    job: {
      id: row.id,
      claimToken: token,
      prompt: fullPrompt(row.prompt, settings.style),
      userPrompt: row.prompt,
      settings,
    },
  });
}
