"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type App = {
  id: number;
  job_title: string | null;
  name: string;
  email: string;
  phone: string | null;
  portfolio_url: string | null;
  cover_letter: string | null;
  resume_path: string | null;
  status: string;
  created_at: string;
};

const STATUSES = ["new", "reviewing", "interviewing", "offered", "rejected"];

export function AppTable({ initialApplications }: { initialApplications: App[] }) {
  const router = useRouter();
  const [apps, setApps] = useState(initialApplications);
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState<number | null>(null);

  const visible = apps.filter((a) => filter === "all" || a.status === filter);

  async function updateStatus(id: number, status: string) {
    const res = await fetch(`/api/admin/applications?id=${id}&status=${status}`, { method: "PUT" });
    if (res.ok) {
      setApps((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      router.refresh();
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this application?")) return;
    await fetch(`/api/admin/applications?id=${id}`, { method: "DELETE" });
    setApps((prev) => prev.filter((a) => a.id !== id));
    router.refresh();
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <select
          className="select w-auto"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <p className="text-sm text-muted">{visible.length} applications</p>
      </div>

      <div className="space-y-3">
        {visible.length === 0 && (
          <p className="card p-8 text-center text-sm text-muted">No applications yet.</p>
        )}
        {visible.map((a) => (
          <div key={a.id} className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-ink">{a.name}</p>
                <p className="text-xs text-muted">
                  {a.email}
                  {a.phone ? ` · ${a.phone}` : ""} · {a.job_title || "General"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  className={`badge appearance-none border-0 cursor-pointer ${
                    a.status === "new"
                      ? "bg-blue-50 text-blue-700"
                      : a.status === "interviewing"
                        ? "bg-purple-50 text-purple-700"
                        : a.status === "offered"
                          ? "bg-green-50 text-green-700"
                          : a.status === "rejected"
                            ? "bg-slate-100 text-slate-600"
                            : "bg-amber-50 text-amber-700"
                  }`}
                  value={a.status}
                  onChange={(e) => updateStatus(a.id, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setExpanded(expanded === a.id ? null : a.id)}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist"
                >
                  {expanded === a.id ? "Hide" : "View"}
                </button>
                <button
                  onClick={() => handleDelete(a.id)}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </div>
            {expanded === a.id && (
              <div className="mt-3 rounded-lg bg-mist p-4">
                {a.cover_letter && (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
                    {a.cover_letter}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-3 text-sm">
                  {a.resume_path && (
                    <a
                      href={a.resume_path}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-deep underline"
                    >
                      Download resume
                    </a>
                  )}
                  {a.portfolio_url && (
                    <a
                      href={a.portfolio_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-deep underline"
                    >
                      Portfolio
                    </a>
                  )}
                </div>
                <p className="mt-2 text-xs text-muted">
                  Submitted {new Date(a.created_at).toLocaleString()}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
