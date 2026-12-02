import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { listJobsForAdmin, parseSettings } from "@/lib/video/jobs";
import { VIDEO_PROVIDERS } from "@/lib/video/providers";
import { siteConfig } from "@/lib/site";
import { VideoJobsTable, type VideoJobView } from "@/components/admin/VideoJobsTable";

export const dynamic = "force-dynamic";

export default async function AdminVideoJobsPage() {
  const user = await requireAdmin();
  if (user.role !== "admin") redirect("/admin");

  const site = siteConfig.url.replace(/\/+$/, "");
  const rows = await listJobsForAdmin("all");
  const jobs: VideoJobView[] = rows.map((r) => {
    let s: ReturnType<typeof parseSettings> | null = null;
    try {
      s = parseSettings(r.settings);
    } catch {
      s = null;
    }
    return {
      id: r.id,
      prompt: r.prompt,
      status: r.status,
      provider: r.provider,
      message: r.message,
      error: r.error,
      worker: r.worker_name,
      userName: r.user_name,
      userEmail: r.user_email,
      duration: s?.duration ?? null,
      ratio: s?.ratio ?? null,
      style: s?.style ?? null,
      title: s?.title ?? "",
      subtitle: s?.subtitle ?? "",
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
      videoUrl: r.status === "done" && r.video_file ? `${site}/api/video/files/${r.video_file}` : null,
    };
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-ink">Video Jobs</h1>
        <p className="mt-1 text-sm text-muted">
          Requests from video.agentverseai.in. Pick a renderer for each waiting job — it then runs and the
          finished video appears in that user&apos;s My Videos list.
        </p>
      </div>
      <VideoJobsTable
        jobs={jobs}
        providers={VIDEO_PROVIDERS.map((p) => ({ id: p.id, label: p.label }))}
      />
    </div>
  );
}
