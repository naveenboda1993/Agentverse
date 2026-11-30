/**
 * Calls the AgentVerse text-to-video Hugging Face Space (Gradio) over its REST API.
 * SERVER-SIDE ONLY: uses HF_TOKEN.
 *
 * Env:
 *   HF_SPACE_URL  e.g. https://yourname-agentverse-text-to-video.hf.space
 *   HF_TOKEN      Hugging Face access token (read)
 */

export type SpaceInput = {
  prompt: string;
  aspect: "16:9 (YouTube)" | "9:16 (Reels / Shorts)" | "1:1 (Square)";
  length: "2 seconds" | "3 seconds" | "5 seconds";
  steps: number;
};

export type SpaceResult = { video: Buffer; seed: number | null };

const MAX_VIDEO_BYTES = 200 * 1024 * 1024;

function config() {
  const base = (process.env.HF_SPACE_URL || "").trim().replace(/\/+$/, "");
  const token = (process.env.HF_TOKEN || "").trim();
  if (!/^https:\/\/[a-z0-9-]+\.hf\.space$/i.test(base)) {
    throw new Error("HF_SPACE_URL is missing or not a https://<name>.hf.space URL");
  }
  if (!token) throw new Error("HF_TOKEN is missing");
  return { base, token };
}

/** Parses Gradio's SSE stream text and returns the "complete" payload. */
function parseSse(text: string): unknown[] {
  const lines = text.split(/\r?\n/);
  let event = "";
  for (const line of lines) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) {
      const data = line.slice(5).trim();
      if (event === "complete") return JSON.parse(data) as unknown[];
      if (event === "error") {
        throw new Error(`Space error: ${data && data !== "null" ? data.slice(0, 300) : "generation failed (quota, timeout or bad input)"}`);
      }
    }
  }
  throw new Error("Space returned no result");
}

function fileUrl(base: string, value: unknown): string {
  const v = value as { video?: { url?: string; path?: string }; url?: string; path?: string } | null;
  const file = v?.video ?? v;
  if (file?.url) return file.url;
  if (file?.path) return `${base}/gradio_api/file=${file.path}`;
  throw new Error("Space result has no video file");
}

export async function generateOnSpace(input: SpaceInput, timeoutMs = 15 * 60 * 1000): Promise<SpaceResult> {
  const { base, token } = config();
  const auth = { Authorization: `Bearer ${token}` };
  const signal = AbortSignal.timeout(timeoutMs);

  // 1) Start the call -> event_id
  const start = await fetch(`${base}/gradio_api/call/generate`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    // Order must match the Space's generate() inputs:
    // prompt, aspect, length, steps, seed, randomize_seed
    body: JSON.stringify({ data: [input.prompt, input.aspect, input.length, input.steps, 42, true] }),
    signal,
  });
  if (!start.ok) throw new Error(`Space start failed: HTTP ${start.status}`);
  const { event_id } = (await start.json()) as { event_id?: string };
  if (!event_id) throw new Error("Space did not return an event_id");

  // 2) Wait for the result (SSE stream closes when done)
  const stream = await fetch(`${base}/gradio_api/call/generate/${encodeURIComponent(event_id)}`, {
    headers: auth,
    signal,
  });
  if (!stream.ok) throw new Error(`Space result failed: HTTP ${stream.status}`);
  const data = parseSse(await stream.text());

  // 3) Download the MP4 (Space links are temporary)
  const url = fileUrl(base, data[0]);
  if (!url.startsWith(base + "/")) throw new Error("Unexpected video URL from Space");
  const file = await fetch(url, { headers: auth, signal });
  if (!file.ok) throw new Error(`Video download failed: HTTP ${file.status}`);
  const size = Number(file.headers.get("content-length") || 0);
  if (size > MAX_VIDEO_BYTES) throw new Error("Video too large");
  const video = Buffer.from(await file.arrayBuffer());
  if (video.length > MAX_VIDEO_BYTES) throw new Error("Video too large");

  const seed = typeof data[1] === "number" ? data[1] : null;
  return { video, seed };
}
