/**
 * Render providers an admin can assign a video job to.
 * - inline:  this Next.js server renders it (calls the Hugging Face Space)
 * - worker:  an external worker (Kaggle notebook, laptop, RunPod…) claims it via
 *            /api/video/worker/claim with { provider: "<id>" }
 * Add future providers here (e.g. { id: "runpod", label: "RunPod RTX 4090", kind: "worker" }).
 */
export const VIDEO_PROVIDERS = [
  { id: "huggingface", label: "Hugging Face Space", kind: "inline" },
  { id: "kaggle", label: "Kaggle worker", kind: "worker" },
] as const;

export type VideoProviderId = (typeof VIDEO_PROVIDERS)[number]["id"];

export const PROVIDER_IDS = VIDEO_PROVIDERS.map((p) => p.id) as [VideoProviderId, ...VideoProviderId[]];

export function isWorkerProvider(id: string): boolean {
  return VIDEO_PROVIDERS.some((p) => p.id === id && p.kind === "worker");
}

export function providerLabel(id: string | null | undefined): string {
  return VIDEO_PROVIDERS.find((p) => p.id === id)?.label ?? (id || "—");
}
