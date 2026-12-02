import path from "path";
import { mkdir, writeFile } from "fs/promises";
import { z } from "zod";
import { execute, query, queryOne } from "@/lib/db";
import { generateOnSpace, type SpaceInput } from "./space";
import { VIDEO_PROVIDERS, isWorkerProvider, type VideoProviderId } from "./providers";

/**
 * Text-to-video jobs.
 *
 * Flow:  user submits  -> 'pending'  (waits for an admin)
 *        admin assigns -> 'queued' with a provider
 *            huggingface: this server renders it (in-process queue, one at a time)
 *            kaggle / other workers: an external worker claims it via /api/video/worker/*
 *        -> 'running' -> 'done' (user sees it in My Videos) or 'failed'
 */

export const videoRequestSchema = z.object({
  prompt: z.string().trim().min(5, "Prompt is too short").max(1000, "Prompt is too long"),
  duration: z.coerce
    .number()
    .int()
    .refine((n) => [2, 3, 5].includes(n), { message: "Choose a length of 2, 3 or 5 seconds" })
    .default(2),
  ratio: z.enum(["9:16", "16:9", "1:1"]).default("9:16"),
  style: z.enum(["cinematic", "realistic", "animated", "product"]).default("cinematic"),
  voice: z.enum(["none", "en", "hi", "te"]).default("none"),
  // Optional on-screen text (Telugu or English), burned in by the renderer
  title: z.string().trim().max(120).optional().default(""),
  subtitle: z.string().trim().max(160).optional().default(""),
});
export type VideoRequest = z.infer<typeof videoRequestSchema>;

export type JobStatus = "pending" | "queued" | "running" | "done" | "failed";

export type JobRow = {
  id: string;
  user_id: number | null;
  prompt: string;
  status: JobStatus;
  provider: string | null;
  step: string;
  message: string | null;
  video_file: string | null;
  seed: number | null;
  seen_at: Date | null;
  created_at: Date;
  updated_at: Date;
};

/** Max unfinished jobs (pending + queued + running) one user may have. */
export function maxOpenJobsPerUser(): number {
  return Number(process.env.VIDEO_MAX_OPEN_JOBS || 5) || 5;
}

/** Minutes a running job may go without an update before it counts as interrupted. */
function runningStaleMinutes(): number {
  return Number(process.env.VIDEO_RUNNING_STALE_MINUTES || 30) || 30;
}

/** Hours a queued job may wait for its worker before it is given up. */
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
  if (duration === 3) return "3 seconds";
  if (duration === 5) return "5 seconds";
  return "2 seconds";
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

export function parseSettings(raw: string | VideoRequest): VideoRequest {
  return typeof raw === "string" ? (JSON.parse(raw) as VideoRequest) : raw;
}

export async function setJob(id: string, fields: Partial<Record<string, string | number | null>>) {
  const keys = Object.keys(fields);
  if (!keys.length) return;
  await execute(
    `UPDATE video_jobs SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`,
    [...keys.map((k) => fields[k] ?? null), id]
  );
}

// ---------------------------------------------------------------- user side
export async function openJobsForUser(userId: number): Promise<number> {
  const row = await queryOne<{ n: number }>(
    "SELECT COUNT(*) AS n FROM video_jobs WHERE user_id = ? AND status IN ('pending','queued','running')",
    [userId]
  );
  return Number(row?.n || 0);
}

export async function createJob(req: VideoRequest, userId: number, ip: string): Promise<string> {
  const id = crypto.randomUUID();
  await execute(
    `INSERT INTO video_jobs (id, user_id, prompt, settings, status, step, message, ip_address)
     VALUES (?, ?, ?, ?, 'pending', 'script', 'Waiting for approval…', ?)`,
    [id, userId, req.prompt, JSON.stringify(req), ip]
  );
  return id;
}

export async function listJobsForUser(userId: number, limit = 50): Promise<JobRow[]> {
  const rows = await query<JobRow>(
    `SELECT id, user_id, prompt, status, provider, step, message, video_file, seed, seen_at, created_at, updated_at
       FROM video_jobs WHERE user_id = ? ORDER BY created_at DESC LIMIT ${Math.min(200, Math.max(1, limit))}`,
    [userId]
  );
  return Promise.all(rows.map(checkStale));
}

export async function markDoneSeen(userId: number): Promise<number> {
  const res = await execute(
    "UPDATE video_jobs SET seen_at = NOW() WHERE user_id = ? AND status = 'done' AND seen_at IS NULL",
    [userId]
  );
  return res.affectedRows;
}

// ---------------------------------------------------------------- admin side
export type AdminJobRow = JobRow & {
  settings: string | VideoRequest;
  user_name: string | null;
  user_email: string | null;
  worker_name: string | null;
  error: string | null;
  assigned_at: Date | null;
};

export async function listJobsForAdmin(status?: string, limit = 200): Promise<AdminJobRow[]> {
  const where = status && status !== "all" ? "WHERE j.status = ?" : "";
  const rows = await query<AdminJobRow>(
    `SELECT j.id, j.user_id, j.prompt, j.settings, j.status, j.provider, j.step, j.message, j.video_file, j.seed,
            j.seen_at, j.created_at, j.updated_at, j.worker_name, j.error, j.assigned_at,
            u.name AS user_name, u.email AS user_email
       FROM video_jobs j LEFT JOIN users u ON u.id = j.user_id
       ${where}
      ORDER BY FIELD(j.status, 'pending', 'queued', 'running', 'failed', 'done'), j.created_at DESC
      LIMIT ${Math.min(500, Math.max(1, limit))}`,
    where ? [status!] : []
  );
  return Promise.all(rows.map((r) => checkStale(r) as Promise<AdminJobRow>));
}

/** Admin picks a provider. Allowed for pending or failed jobs (failed = retry). */
export async function assignJob(id: string, provider: VideoProviderId, adminId: number): Promise<boolean> {
  const worker = isWorkerProvider(provider);
  const label = VIDEO_PROVIDERS.find((p) => p.id === provider)?.label ?? provider;
  const res = await execute(
    `UPDATE video_jobs
        SET status = 'queued', provider = ?, step = 'render', error = NULL,
            message = ?, claim_token = NULL, worker_name = NULL, claimed_at = NULL,
            video_file = NULL, seen_at = NULL, assigned_by = ?, assigned_at = NOW()
      WHERE id = ? AND status IN ('pending', 'failed')`,
    [provider, worker ? `Queued for ${label}…` : "Queued for rendering…", adminId, id]
  );
  if (!res.affectedRows) return false;
  if (!worker) enqueueInline(id);
  return true;
}

export async function cancelJob(id: string, reason?: string): Promise<boolean> {
  const res = await execute(
    `UPDATE video_jobs SET status = 'failed', message = ?, claim_token = NULL
      WHERE id = ? AND status IN ('pending', 'queued')`,
    [reason?.trim() ? reason.trim().slice(0, 250) : "Cancelled by admin.", id]
  );
  return res.affectedRows > 0;
}

// ---------------------------------------------------------------- inline (Hugging Face) queue
type QueueState = { ids: string[]; running: boolean };
const g = globalThis as unknown as { __videoQueue?: QueueState };
const queue: QueueState = (g.__videoQueue ??= { ids: [], running: false });

function enqueueInline(id: string) {
  if (!queue.ids.includes(id)) queue.ids.push(id);
  void drain();
}

async function drain() {
  if (queue.running) return;
  queue.running = true;
  try {
    while (queue.ids.length) {
      const id = queue.ids.shift()!;
      await runInline(id);
    }
  } finally {
    queue.running = false;
  }
}

async function runInline(id: string) {
  try {
    const row = await queryOne<{ prompt: string; settings: string | VideoRequest; status: string }>(
      "SELECT prompt, settings, status FROM video_jobs WHERE id = ?",
      [id]
    );
    if (!row || row.status !== "queued") return; // cancelled meanwhile
    const settings = parseSettings(row.settings);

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

// ---------------------------------------------------------------- reads
/** Marks jobs whose renderer went silent as failed (pending jobs never expire). */
async function checkStale<T extends JobRow>(job: T): Promise<T> {
  const ageMin = (Date.now() - new Date(job.updated_at).getTime()) / 60000;
  const inline = job.provider !== null && !isWorkerProvider(job.provider);
  const inThisProcess = queue.ids.includes(job.id) || (inline && queue.running);

  if (job.status === "running" && ageMin > runningStaleMinutes() && !inThisProcess) {
    const message = "This job was interrupted. Please try again.";
    await setJob(job.id, { status: "failed", message });
    return { ...job, status: "failed", message };
  }
  if (job.status === "queued" && !inThisProcess) {
    const limit = inline ? runningStaleMinutes() : queuedTtlHours() * 60;
    if (ageMin > limit) {
      const message = "No renderer picked up this job. Please try again later.";
      await setJob(job.id, { status: "failed", message });
      return { ...job, status: "failed", message };
    }
  }
  return job;
}

export async function getJob(id: string): Promise<JobRow | null> {
  const job = await queryOne<JobRow>(
    `SELECT id, user_id, prompt, status, provider, step, message, video_file, seed, seen_at, created_at, updated_at
       FROM video_jobs WHERE id = ?`,
    [id]
  );
  return job ? checkStale(job) : null;
}

/** Shape sent to the video site. */
export function publicJob(job: JobRow, site: string) {
  return {
    id: job.id,
    prompt: job.prompt,
    status: job.status,
    step: job.step,
    message: job.message,
    createdAt: job.created_at,
    updatedAt: job.updated_at,
    isNew: job.status === "done" && !job.seen_at,
    videoUrl: job.status === "done" && job.video_file ? `${site}/api/video/files/${job.video_file}` : null,
  };
}
