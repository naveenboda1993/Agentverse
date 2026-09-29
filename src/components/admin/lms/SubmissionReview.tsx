"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type SubmissionRow = {
  id: number;
  status: "submitted" | "approved" | "needs_revision";
  answer_text: string | null;
  link_url: string | null;
  file_name: string | null;
  original_file_name: string | null;
  feedback: string | null;
  submitted_at: string;
  student_name: string;
  student_email: string;
  lesson_title: string;
  course_title: string;
  course_id: number;
  lesson_id: number;
};

const BADGE: Record<SubmissionRow["status"], string> = {
  submitted: "bg-blue-50 text-deep",
  approved: "bg-green-50 text-green-700",
  needs_revision: "bg-amber-50 text-amber-700",
};

export function SubmissionReview({ rows }: { rows: SubmissionRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<number | null>(rows.find((r) => r.status === "submitted")?.id ?? null);
  const [feedback, setFeedback] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function review(id: number, status: "approved" | "needs_revision") {
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/lms/submissions", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, feedback: feedback[id] ?? rows.find((r) => r.id === id)?.feedback ?? "" }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not save review");
      return;
    }
    router.refresh();
  }

  if (rows.length === 0) {
    return <div className="card p-10 text-center text-sm text-muted">No submissions here.</div>;
  }

  return (
    <div className="space-y-3">
      {error && <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">{error}</p>}
      {rows.map((r) => (
        <div key={r.id} className="card overflow-hidden">
          <button
            type="button"
            onClick={() => setOpen(open === r.id ? null : r.id)}
            className="flex w-full flex-col gap-1 px-5 py-4 text-left sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="truncate font-medium text-ink">
                {r.student_name} <span className="text-sm font-normal text-muted">· {r.student_email}</span>
              </p>
              <p className="truncate text-sm text-muted">
                {r.course_title} → {r.lesson_title}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="text-xs text-muted">{new Date(r.submitted_at).toLocaleString("en-IN")}</span>
              <span className={`badge ${BADGE[r.status]}`}>{r.status.replace("_", " ")}</span>
            </div>
          </button>
          {open === r.id && (
            <div className="space-y-4 border-t border-line px-5 py-5">
              {r.answer_text && (
                <div>
                  <p className="label">Answer</p>
                  <p className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-lg bg-mist p-4 text-sm text-ink">{r.answer_text}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-4 text-sm">
                {r.link_url && (
                  <a href={r.link_url} target="_blank" rel="noreferrer noopener" className="font-medium text-deep underline">
                    Open submitted link ↗
                  </a>
                )}
                {r.file_name && (
                  <a href={`/api/lms/submissions/${r.id}/file`} className="font-medium text-deep underline">
                    Download file ({r.original_file_name || "file"})
                  </a>
                )}
              </div>
              <div>
                <label className="label">Feedback to learner</label>
                <textarea
                  className="textarea"
                  rows={4}
                  value={feedback[r.id] ?? r.feedback ?? ""}
                  onChange={(e) => setFeedback((f) => ({ ...f, [r.id]: e.target.value }))}
                  placeholder="What was good, what to improve…"
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={busy} onClick={() => review(r.id, "approved")} className="btn-primary disabled:opacity-60">
                  Approve
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => review(r.id, "needs_revision")}
                  className="btn-outline disabled:opacity-60"
                >
                  Request changes
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
