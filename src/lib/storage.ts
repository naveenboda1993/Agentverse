import path from "path";
import { mkdir, readFile, stat, unlink, writeFile } from "fs/promises";

/**
 * Runtime file storage for CMS media and job-application resumes.
 *
 * `next start` only serves files that were in public/ at build time, so
 * anything uploaded afterwards would 404. Uploads therefore live outside
 * public/ (default: <project>/storage/uploads, override with UPLOAD_DIR) and
 * are served by route handlers:
 *   - media   → GET /uploads/media/<file>          (public)
 *   - resumes → GET /api/admin/applications/<id>/resume (admin only)
 *   - lms (lesson resources) → GET /api/lms/resources/<id> (enrolled learners)
 *   - submissions (assignment files) → learner who submitted + admins
 *
 * Files written by older versions under public/uploads are still found
 * (read + delete) so existing URLs in the database keep working.
 */
export type UploadKind = "media" | "resumes" | "lms" | "submissions";

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  zip: "application/zip",
};

// Upload names are always <uuid>.<ext>; anything else is rejected, which
// also rules out path traversal.
const SAFE_NAME = /^[A-Za-z0-9-]{1,80}\.(jpg|png|webp|gif|pdf|docx|pptx|xlsx|zip)$/;

function uploadRoot(): string {
  return process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.join(process.cwd(), "storage", "uploads");
}

function legacyRoot(): string {
  return path.join(process.cwd(), "public", "uploads");
}

export function isSafeUploadName(name: string): boolean {
  return SAFE_NAME.test(name);
}

export function mimeForUpload(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  return MIME_BY_EXT[ext] || "application/octet-stream";
}

/** "/uploads/media/abc.png" → "abc.png" (or null if it is not a stored upload). */
export function uploadNameFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const name = url.split("?")[0].split("/").pop() || "";
  return isSafeUploadName(name) ? name : null;
}

/** Saves a file and returns the URL path stored in the database. */
export async function saveUpload(kind: UploadKind, name: string, data: Buffer): Promise<string> {
  if (!isSafeUploadName(name)) throw new Error("Unsafe upload name");
  const dir = path.join(uploadRoot(), kind);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), data);
  return `/uploads/${kind}/${name}`;
}

async function locate(kind: UploadKind, name: string): Promise<string | null> {
  if (!isSafeUploadName(name)) return null;
  for (const root of [uploadRoot(), legacyRoot()]) {
    const full = path.join(root, kind, name);
    try {
      if ((await stat(full)).isFile()) return full;
    } catch {
      // not in this root
    }
  }
  return null;
}

export async function readUpload(
  kind: UploadKind,
  name: string
): Promise<{ data: Buffer; mime: string } | null> {
  const full = await locate(kind, name);
  if (!full) return null;
  return { data: await readFile(full), mime: mimeForUpload(name) };
}

export async function deleteUpload(kind: UploadKind, name: string | null): Promise<void> {
  if (!name) return;
  const full = await locate(kind, name);
  if (full) await unlink(full).catch(() => {});
}
