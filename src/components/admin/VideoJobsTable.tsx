"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export type VideoJobView = {
  id: string;
  prompt: string;
  status: "pending" | "queued" | "running" | "done" | "failed";
  provider: string | null;
  message: string | null;
  error: string | null;
  worker: string | null;
  userName: string | null;
  userEmail: string | null;
  duration: number | null;
  ratio: string | null;
  style: string | null;
  title: string;
  subtitle: string;
  createdAt: string;
  updatedAt: string;
  videoUrl: string | null;
};

type Provider = { id: string; label: string };

const STATUS_STYLE: Record<VideoJobView["status"], string> = {
  pending: "bg-amber-50 text-amber-700",
  queued: "bg-blue-50 text-blue-700",
  running: "bg-indigo-50 text-indigo-700",
  done: "bg-green-50 text-green-700",
  failed: "bg-red-50 text-red-700",
};

const STATUS_LABEL: Record<VideoJobView["status"], string> = {
  pending: "Waiting for you",
  queued: "Queued",
  running: "Rendering",
  done: "Done",
  failed: "Failed",
};

const FILTERS = ["pending", "queued", "running", "done", "failed", "all"] as const;

export function VideoJobsTable({ jobs, providers }: { jobs: VideoJobView[]; providers: Provider[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("pending");
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  // Keep the queue fresh while the page is open
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 15000);
    return () => clearInterval(t);
  }, [router]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: jobs.length };
    for (const j of jobs) c[j.status] = (c[j.status] || 0) + 1;
    return c;
  }, [jobs]);

  const shown = filter === "all" ? jobs : jobs.filter((j) => j.status === filter);

  async function act(id: string, body: Record<string, string>) {
    setError("");
    setBusy(id);
    try {
      const res = await fetch(`/api/admin/video-jobs/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.error || "Action failed");
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`badge ${filter === f ? "bg-deep text-white" : "bg-mist text-ink"}`}
          >
            {f === "all" ? "All" : STATUS_LABEL[f]} ({counts[f] || 0})
          </button>
        ))}
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">{error}</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Requested</th>
              <th>User</th>
              <th>Prompt</th>
              <th>Status</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-muted">
                  No jobs here.
                </td>
              </tr>
            )}
            {shown.map((j) => {
              const canAssign = j.status === "pending" || j.status === "failed";
              const canCancel = j.status === "pending" || j.status === "queued";
              const selected = choice[j.id] || providers[0]?.id || "";
              return (
                <tr key={j.id}>
                  <td className="whitespace-nowrap text-muted">{new Date(j.createdAt).toLocaleString()}</td>
                  <td>
                    <div className="font-medium text-ink">{j.userName || "—"}</div>
                    <div className="text-xs text-muted">{j.userEmail || ""}</div>
                  </td>
                  <td className="max-w-md">
                    <div className="line-clamp-2 text-ink" title={j.prompt}>
                      {j.prompt}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1 text-xs text-muted">
                      {j.duration && <span className="badge bg-mist text-ink">{j.duration}s</span>}
                      {j.ratio && <span className="badge bg-mist text-ink">{j.ratio}</span>}
                      {j.style && <span className="badge bg-mist text-ink">{j.style}</span>}
                      {j.title && <span className="badge bg-mist text-ink">Title: {j.title}</span>}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${STATUS_STYLE[j.status]}`}>{STATUS_LABEL[j.status]}</span>
                    <div className="mt-1 text-xs text-muted">
                      {j.provider ? providers.find((p) => p.id === j.provider)?.label || j.provider : ""}
                      {j.worker ? ` · ${j.worker}` : ""}
                    </div>
                    {j.status === "failed" && (j.error || j.message) && (
                      <div className="mt-1 max-w-xs truncate text-xs text-red-600" title={j.error || j.message || ""}>
                        {j.error || j.message}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {canAssign && (
                        <>
                          <select
                            className="select !w-auto !py-1.5 text-sm"
                            value={selected}
                            onChange={(e) => setChoice({ ...choice, [j.id]: e.target.value })}
                          >
                            {providers.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.label}
                              </option>
                            ))}
                          </select>
                          <button
                            disabled={busy === j.id}
                            onClick={() => act(j.id, { action: "assign", provider: selected })}
                            className="btn-primary !px-3 !py-1.5 text-sm disabled:opacity-60"
                          >
                            {j.status === "failed" ? "Retry" : "Assign"}
                          </button>
                        </>
                      )}
                      {canCancel && (
                        <button
                          disabled={busy === j.id}
                          onClick={() => {
                            if (confirm("Cancel this video request?")) act(j.id, { action: "cancel" });
                          }}
                          className="badge bg-red-50 text-red-700"
                        >
                          Cancel
                        </button>
                      )}
                      {j.videoUrl && (
                        <a href={j.videoUrl} target="_blank" rel="noreferrer" className="badge bg-green-50 text-green-700">
                          ▶ Play
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted">Refreshes every 15 seconds.</p>
    </div>
  );
}
