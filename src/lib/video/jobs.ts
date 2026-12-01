import path from "path";
import { mkdir, writeFile } from "fs/promises";
import { z } from "zod";
import { execute, queryOne } from "@/lib/db";
import { generateOnSpace, type SpaceInput } from "./space";

/**
 * Text-to-video jobs. Rendering takes minutes, so POST returns a job id at once
 * and the browser polls GET /api/video/jobs/<id>.
 *
 * Two modes (env VIDEO_MODE):
 *   inline (default) — this Node process renders via the Hugging Face Space,
 *                      one job at a time.
 *   worker           — jobs stay queued; an external render worker (Kaggle,
 *                      laptop, RunPod…) claims them through /api/video/worker/*.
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
  // Optional on-screen text (Telugu or English), burned in by the worker
  title: z.string().trim().max(120).optional().default(""),
  subtitle: z.string().trim().max(160).optional().default(""),
});
export type VideoRequest = z.infer<typeof videoRequestSchema>;

export type JobRow = {
  id: string;
  status: "queued" | "running" | "done" | "failed";
  step: string;
  message: string | null;
  video_file: string | null;
  seed: number | null;
  created_at: Date;
  updated_at: Date;
};

export const MAX_QUEUE = 10;

export function videoMode(): "inline" | "worker" {
  return process.env.VIDEO_MODE === "worker" ? "worker" : "inline";
}

/** Minutes a running job may go without an update before it counts as interrupted. */
function runningStaleMinutes(): number {
  return Number(process.env.VIDEO_RUNNING_STALE_MINUTES || 30) || 30;
}

/** Hours a queued job may wait for a worker (worker mode) before it is given up. */
function queuedTtlHours(): number {
  return Number(process.env.VIDEO_QUEUE_TTL_HOURS || 24) || 24;
}

const ASPECT: Record<VideoRequest["ratio"], SpaceInput["aspect"]> = {
  "16:9": "16:9 (YouTube)",
  "9:16": "9:16 (Reels / Shorts)",
  "1:1": "1:1 (Square)",
};

export const STYLE_HINT: Record<VideoRequest["style"], string> = {
  cinematic: "cinematic lighting, film look, smooth camera movement",
  realistic: "photorealistic, natural lighting, realistic motion",
  animated: "3D animated style, vibrant colors, smooth animation",
  product: "clean studio product shot, commercial advertising style, sharp focus",
};

/** The prompt actually sent to the model: user text + style hint. */
export function fullPrompt(prompt: string, style: VideoRequest["style"]): string {
  return `${prompt.trim()}. ${STYLE_HINT[style] ?? ""}`.trim();
}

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

/** Saves a finished MP4 for a job and returns its file name. */
export async function saveVideoFile(id: string, video: Buffer): Promise<string> {
  const name = `${id}.mp4`;
  if (!SAFE_VIDEO_NAME.test(name)) throw new Error("Unsafe video name");
  await mkdir(videoRoot(), { recursive: true });
  await writeFile(path.join(videoRoot(), name), video);
  return name;
}

// ---- in-process queue (inline mode; kept on globalThis so dev hot-reload doesn't duplicate it) ----
type QueueState = { ids: string[]; running: boolean };
const g = globalThis as unknown as { __videoQueue?: QueueState };
const queue: QueueState = (g.__videoQueue ??= { ids: [], running: false });

export async function queueSize(): Promise<number> {
  if (videoMode() === "worker") {
    const row = await queryOne<{ n: number }>(
      "SELECT COUNT(*) AS n FROM video_jobs WHERE status IN ('queued','running')"
    );
    return Number(row?.n || 0);
  }
  return queue.ids.length + (queue.running ? 1 : 0);
}

export async function createJob(req: VideoRequest, ip: string): Promise<string> {
  const id = crypto.randomUUID();
  const waiting = videoMode() === "worker" ? "Waiting for a render worker…" : "Waiting in queue…";
  await execute(
    `INSERT INTO video_jobs (id, prompt, settings, status, step, message, ip_address)
     VALUES (?, ?, ?, 'queued', 'render', ?, ?)`,
    [id, req.prompt, JSON.stringify(req), waiting, ip]
  );
  if (videoMode() === "inline") {
    queue.ids.push(id);
    void drain();
  }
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

export async function setJob(id: string, fields: Partial<Record<string, string | number | null>>) {
  const keys = Object.keys(fields);
  if (!keys.length) return;
  await execute(
    `UPDATE video_jobs SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`,
    [...keys.map((k) => fields[k] ?? null), id]
  );
}

export function parseSettings(raw: string | VideoRequest): VideoRequest {
  return typeof raw === "string" ? (JSON.parse(raw) as VideoRequest) : raw;
}

async function runJob(id: string) {
  try {
    const row = await queryOne<{ prompt: string; settings: string | VideoRequest }>(
      "SELECT prompt, settings FROM video_jobs WHERE id = ?",
      [id]
    );
    if (!row) return;
    const settings = parseSettings(row.settings);

    // Phase 1 (test): one clip straight from the prompt. The script / shot-planning,
    // QA and audio agents from the project plan plug in here later.
    await setJob(id, { status: "running", step: "render", message: "Generating your video on GPU…" });

    const { video, seed } = await generateOnSpace({
      prompt: fullPrompt(row.prompt, settings.style),
      aspect: ASPECT[settings.ratio],
      length: clipLength(settings.duration),
      steps: clipSteps(),
    });

    await setJob(id, { step: "assemble", message: "Saving your video…" });
    const name = await saveVideoFile(id, video);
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
    "SELECT id, status, step, message, video_file, seed, created_at, updated_at FROM video_jobs WHERE id = ?",
    [id]
  );
  if (!job) return null;

  const ageMin = (Date.now() - new Date(job.updated_at).getTime()) / 60000;
  const inThisProcess = queue.ids.includes(id) || queue.running;

  // A running job whose worker stopped sending updates
  if (job.status === "running" && ageMin > runningStaleMinutes() && !inThisProcess) {
    const message = "This job was interrupted. Please try again.";
    await setJob(id, { status: "failed", message });
    return { ...job, status: "failed", message };
  }
  // A queued job nobody picked up (inline: lost on restart; worker: no worker for too long)
  const queuedLimitMin = videoMode() === "worker" ? queuedTtlHours() * 60 : runningStaleMinutes();
  if (job.status === "queued" && ageMin > queuedLimitMin && !inThisProcess) {
    const message = "No render worker was available. Please try again later.";
    await setJob(id, { status: "failed", message });
    return { ...job, status: "failed", message };
  }
  return job;
}
