"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type Lead = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  service: string | null;
  budget: string | null;
  timeline: string | null;
  message: string;
  status: string;
  /** "website" or "mobile_app"; missing until database/mobile_app_leads.sql is applied. */
  source?: string | null;
  created_at: string;
};

const STATUSES = ["new", "contacted", "in_progress", "converted", "closed"];
const STATUS_STYLE: Record<string, string> = {
  new: "bg-blue-50 text-blue-700",
  contacted: "bg-amber-50 text-amber-700",
  in_progress: "bg-purple-50 text-purple-700",
  converted: "bg-green-50 text-green-700",
  closed: "bg-slate-100 text-slate-600",
};

export function LeadTable({ initialLeads }: { initialLeads: Lead[] }) {
  const router = useRouter();
  const [leads, setLeads] = useState(initialLeads);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);

  const visible = leads.filter(
    (l) =>
      (filter === "all" || l.status === filter) &&
      (q === "" ||
        l.name.toLowerCase().includes(q.toLowerCase()) ||
        l.email.toLowerCase().includes(q.toLowerCase()) ||
        (l.company || "").toLowerCase().includes(q.toLowerCase()))
  );

  async function updateStatus(id: number, status: string) {
    const res = await fetch(`/api/admin/leads?id=${id}&status=${status}`, { method: "PUT" });
    if (res.ok) {
      setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
      router.refresh();
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this lead?")) return;
    await fetch(`/api/admin/leads?id=${id}`, { method: "DELETE" });
    setLeads((prev) => prev.filter((l) => l.id !== id));
    router.refresh();
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          className="input max-w-64"
          placeholder="Search name, email, company…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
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
        <p className="text-sm text-muted">
          {visible.length} of {leads.length} leads
        </p>
      </div>

      <div className="space-y-3">
        {visible.length === 0 && (
          <p className="card p-8 text-center text-sm text-muted">No leads match.</p>
        )}
        {visible.map((l) => (
          <div key={l.id} className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-ink">
                  {l.name} {l.company && <span className="text-muted">· {l.company}</span>}
                  {l.source === "mobile_app" && (
                    <span className="ml-2 rounded-full bg-azure/10 px-2 py-0.5 text-xs font-semibold text-deep">
                      Mobile app
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted">
                  {l.email}
                  {l.phone ? ` · ${l.phone}` : ""}
                  {l.service ? ` · Interested in: ${l.service}` : ""}
                  {l.budget ? ` · Budget: ${l.budget}` : ""}
                  {l.timeline ? ` · Timeline: ${l.timeline}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  className={`badge ${STATUS_STYLE[l.status]} appearance-none border-0 cursor-pointer`}
                  value={l.status}
                  onChange={(e) => updateStatus(l.id, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setExpanded(expanded === l.id ? null : l.id)}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist"
                >
                  {expanded === l.id ? "Hide" : "View"}
                </button>
                <button
                  onClick={() => handleDelete(l.id)}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </div>
            {expanded === l.id && (
              <div className="mt-3 rounded-lg bg-mist p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{l.message}</p>
                <p className="mt-2 text-xs text-muted">
                  Submitted {new Date(l.created_at).toLocaleString()}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
