import path from "path";
import { stat, open } from "fs/promises";
import { queryOne } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { SAFE_VIDEO_NAME, videoRoot } from "@/lib/video/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/video/files/<uuid>.mp4 — streams a finished video (supports Range for seeking/Safari).
 * Private: only the job's owner or an admin (AgentVerse session cookie). ?download=1 saves the file.
 */
export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!SAFE_VIDEO_NAME.test(name)) return new Response("Not found", { status: 404 });

  const user = await getSessionUser();
  if (!user) return new Response("Please sign in", { status: 401 });
  const owner = await queryOne<{ user_id: number | null }>(
    "SELECT user_id FROM video_jobs WHERE video_file = ? LIMIT 1",
    [name]
  );
  if (!owner || (owner.user_id !== user.id && user.role !== "admin")) {
    return new Response("Not found", { status: 404 });
  }
  const download = new URL(request.url).searchParams.get("download") === "1";

  const full = path.join(videoRoot(), name);
  let size: number;
  try {
    size = (await stat(full)).size;
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const base: Record<string, string> = {
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=3600",
    "Content-Disposition": `${download ? "attachment" : "inline"}; filename="agentverse-${name}"`,
  };

  let start = 0;
  let end = size - 1;
  let status = 200;
  const range = request.headers.get("range");
  const m = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (m && (m[1] || m[2])) {
    if (m[1]) {
      start = Number(m[1]);
      end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    } else {
      start = Math.max(0, size - Number(m[2]));
    }
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    status = 206;
    base["Content-Range"] = `bytes ${start}-${end}/${size}`;
  }

  const fh = await open(full, "r");
  const length = end - start + 1;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const chunk = 1024 * 1024;
        let pos = start;
        while (pos <= end) {
          const n = Math.min(chunk, end - pos + 1);
          const buf = Buffer.alloc(n);
          const { bytesRead } = await fh.read(buf, 0, n, pos);
          if (!bytesRead) break;
          controller.enqueue(new Uint8Array(buf.subarray(0, bytesRead)));
          pos += bytesRead;
        }
        controller.close();
      } catch (e) {
        controller.error(e);
      } finally {
        await fh.close();
      }
    },
  });

  return new Response(stream, { status, headers: { ...base, "Content-Length": String(length) } });
}
