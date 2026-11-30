import path from "path";
import { mkdir, writeFile } from "fs/promises";
import { z } from "zod";
import { execute, queryOne } from "@/lib/db";
import { generateOnSpace, type SpaceInput } from "./space";

/**
 * Text-to-video jobs. Rendering takes minutes, so POST returns a job id at once
 * and the work runs in this Node process (one job at a time, to respect the
 * Space's GPU quota). The browser polls GET /api/video/jobs/<id>.
 *
 * Note: this in-process queue suits a single long-running `next start` server
 * (Hostinger Node.js). Jobs still queued when the server restarts are marked
 * failed after STALE_MINUTES.
 */

export const videoRequestSchema = z.object({
  prompt: z.string().trim().min(5, "Prompt is too short").max(1000, "Prompt is too long"),
  duration: z.coerce
    .number()
    .int()
    .refine((n) => [2, 3, 5, 15, 30, 60].includes(n), { message: "Choose a length of 2, 3 or 5 seconds" })
    .default(2),
  ratio: z.enum(["9:16", "16:9", "1:1"]).default("9:16"),
  style: z.enum(["cinematic", "realistic", "animated", "product"]).default("cinematic"),
  voice: z.enum(["none", "en", "hi", "te"]).default("none"),
});
export type VideoRequest = z.infer<typeof videoRequestSchema>;

export type JobRow = {
  id: string;
  status: "queued" | "running" | "done" | "failed";
  step: string;
  message: string | null;
  video_file: string | null;
  seed: number | null;
  updated_at: Date;
};

const STALE_MINUTES = 20;
export const MAX_QUEUE = 10;

const ASPECT: Record<VideoRequest["ratio"], SpaceInput["aspect"]> = {
  "16:9": "16:9 (YouTube)",
  "9:16": "9:16 (Reels / Shorts)",
  "1:1": "1:1 (Square)",
};

const STYLE_HINT: Record<VideoRequest["style"], string> = {
  cinematic: "cinematic lighting, film look, smooth camera movement",
  realistic: "photorealistic, natural lighting, realistic motion",
  animated: "3D animated style, vibrant colors, smooth animation",
  product: "clean studio product shot, commercial advertising style, sharp focus",
};

function clipLength(duration?: number): SpaceInput["length"] {
  // The Space renders single clips of 2, 3 or 5 seconds. Longer choices (15/30/60)
  // need multi-shot stitching; until then they fall back to VIDEO_CLIP_LENGTH.
  if (duration === 2) return "2 seconds";
  if (duration === 3) return "3 seconds";
  if (duration === 5) return "5 seconds";
  const v = process.env.VIDEO_CLIP_LENGTH;
  return v === "3 seconds" || v === "5 seconds" ? v : "2 seconds";
}

function clipSteps(): number {
  const n = Number(process.env.VIDEO_STEPS || 30);
  return Number.isFinite(n) ? Math.min(50, Math.max(10, Math.round(n))) : 30;
}

export function videoRoot(): string {
  const base = process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.join(process.cwd(), "storage", "uploads");
  return path.join(base, "videos");
}

export const SAFE_VIDEO_NAME = /^[0-9a-f-]{36}\.mp4$/;

// ---- queue (kept on globalThis so dev hot-reload doesn't duplicate it) ----
type QueueState = { ids: string[]; running: boolean };
const g = globalThis as unknown as { __videoQueue?: QueueState };
const queue: QueueState = (g.__videoQueue ??= { ids: [], running: false });

export function queueSize(): number {
  return queue.ids.length + (queue.running ? 1 : 0);
}

export async function createJob(req: VideoRequest, ip: string): Promise<string> {
  const id = crypto.randomUUID();
  await execute(
    `INSERT INTO video_jobs (id, prompt, settings, status, step, message, ip_address)
     VALUES (?, ?, ?, 'queued', 'render', 'Waiting in queue…', ?)`,
    [id, req.prompt, JSON.stringify(req), ip]
  );
  queue.ids.push(id);
  void drain();
  return id;
}

async function drain() {
  if (queue.running) return;
  queue.running = true;
  try {
    while (queue.ids.length) {
      const id = queue.ids.shift()!;
      await runJob(id);
    }
  } finally {
    queue.running = false;
  }
}

async function setJob(id: string, fields: Partial<Record<string, string | number | null>>) {
  const keys = Object.keys(fields);
  if (!keys.length) return;
  await execute(
    `UPDATE video_jobs SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`,
    [...keys.map((k) => fields[k] ?? null), id]
  );
}

async function runJob(id: string) {
  try {
    const row = await queryOne<{ prompt: string; settings: string | VideoRequest }>(
      "SELECT prompt, settings FROM video_jobs WHERE id = ?",
      [id]
    );
    if (!row) return;
    const settings: VideoRequest =
      typeof row.settings === "string" ? JSON.parse(row.settings) : row.settings;

    // Phase 1 (test): one clip straight from the prompt. The script / shot-planning,
    // QA and audio agents from the project plan plug in here later.
    await setJob(id, { status: "running", step: "render", message: "Generating your video on GPU…" });

    const { video, seed } = await generateOnSpace({
      prompt: `${row.prompt.trim()}. ${STYLE_HINT[settings.style]}`,
      aspect: ASPECT[settings.ratio],
      length: clipLength(settings.duration),
      steps: clipSteps(),
    });

    await setJob(id, { step: "assemble", message: "Saving your video…" });
    const name = `${id}.mp4`;
    await mkdir(videoRoot(), { recursive: true });
    await writeFile(path.join(videoRoot(), name), video);

    await setJob(id, { status: "done", step: "assemble", message: "Your video is ready.", video_file: name, seed });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error(`[video] job ${id} failed:`, detail);
    const quota = /quota|exceeded/i.test(detail);
    await setJob(id, {
      status: "failed",
      message: quota
        ? "Our GPU quota is used up for now. Please try again later."
        : "Video generation failed. Please try again.",
      error: detail.slice(0, 2000),
    }).catch(() => {});
  }
}

export async function getJob(id: string): Promise<JobRow | null> {
  const job = await queryOne<JobRow>(
    "SELECT id, status, step, message, video_file, seed, updated_at FROM video_jobs WHERE id = ?",
    [id]
  );
  if (!job) return null;

  const stillWorking = job.status === "queued" || job.status === "running";
  const inThisProcess = queue.ids.includes(id) || queue.running;
  const ageMin = (Date.now() - new Date(job.updated_at).getTime()) / 60000;
  if (stillWorking && ageMin > STALE_MINUTES && !inThisProcess) {
    await setJob(id, { status: "failed", message: "This job was interrupted. Please try again." });
    return { ...job, status: "failed", message: "This job was interrupted. Please try again." };
  }
  return job;
}
