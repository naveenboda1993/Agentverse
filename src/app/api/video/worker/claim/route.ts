import { NextResponse } from "next/server";
import { z } from "zod";
import { execute, queryOne } from "@/lib/db";
import { requireWorker } from "@/lib/video/worker-auth";
import { fullPrompt, parseSettings, type VideoRequest } from "@/lib/video/jobs";
import { isWorkerProvider } from "@/lib/video/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  worker: z.string().trim().max(60).optional().default("worker"),
  // Which provider this worker serves; it only gets jobs an admin assigned to it
  provider: z.string().trim().max(20).optional().default("kaggle"),
});

/**
 * POST /api/video/worker/claim  (Authorization: Bearer WORKER_SECRET)  { worker?: "kaggle-t4", provider?: "kaggle" }
 * Atomically takes the oldest job an admin assigned to this provider.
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
  const parsed = bodySchema.safeParse(raw ?? {});
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { worker, provider } = parsed.data;
  if (!isWorkerProvider(provider)) {
    return NextResponse.json({ error: `Unknown worker provider "${provider}"` }, { status: 400 });
  }

  const token = crypto.randomUUID();
  const res = await execute(
    `UPDATE video_jobs
        SET status = 'running', step = 'render', message = 'Picked up by a render worker…',
            claim_token = ?, worker_name = ?, claimed_at = NOW()
      WHERE status = 'queued' AND provider = ?
      ORDER BY assigned_at ASC, created_at ASC
      LIMIT 1`,
    [token, worker, provider]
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
