"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DesktopUploadNotice } from "@/components/DesktopUploadNotice";

type SubmissionView = {
  id: number;
  status: "submitted" | "approved" | "needs_revision";
  answer_text: string | null;
  link_url: string | null;
  original_file_name: string | null;
  has_file: boolean;
  feedback: string | null;
  submitted_at: string;
};

const STATUS: Record<SubmissionView["status"], { label: string; cls: string; note: string }> = {
  submitted: {
    label: "Submitted — awaiting review",
    cls: "bg-blue-50 text-deep",
    note: "Our team will review your work. You can update your submission until it's approved.",
  },
  approved: { label: "Approved ✓", cls: "bg-green-50 text-green-700", note: "Great work — this task is complete." },
  needs_revision: {
    label: "Changes requested",
    cls: "bg-amber-50 text-amber-800",
    note: "Please read the feedback below and resubmit.",
  },
};

export function AssignmentPanel({
  lessonId,
  submission,
  canSubmit,
}: {
  lessonId: number;
  submission: SubmissionView | null;
  canSubmit: boolean;
}) {
  const router = useRouter();
  const [text, setText] = useState(submission?.answer_text || "");
  const [link, setLink] = useState(submission?.link_url || "");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    const fd = new FormData();
    fd.set("lessonId", String(lessonId));
    fd.set("answer_text", text);
    fd.set("link_url", link);
    if (file) fd.set("file", file);
    const res = await fetch("/api/lms/assignment", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not submit");
      return;
    }
    setSaved(true);
    setFile(null);
    router.refresh();
  }

  const status = submission ? STATUS[submission.status] : null;
  const locked = submission?.status === "approved";

  return (
    <div className="space-y-5">
      {status && submission && (
        <div className={`rounded-2xl p-5 ${status.cls}`}>
          <p className="font-semibold">{status.label}</p>
          <p className="mt-1 text-sm opacity-90">{status.note}</p>
          {submission.feedback && (
            <div className="mt-4 rounded-xl bg-white/70 p-4 text-sm text-ink">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Reviewer feedback</p>
              <p className="whitespace-pre-wrap">{submission.feedback}</p>
            </div>
          )}
          {submission.has_file && (
            <a href={`/api/lms/submissions/${submission.id}/file`} className="mt-3 inline-block text-sm font-medium underline">
              Download your file ({submission.original_file_name || "file"})
            </a>
          )}
        </div>
      )}

      {canSubmit && !locked && (
        <form onSubmit={submit} className="rounded-2xl border border-line bg-white p-6">
          <h3 className="text-lg font-semibold text-ink">{submission ? "Update your submission" : "Submit your work"}</h3>
          <p className="mt-1 text-sm text-muted">Add a written answer, a link, a file — or any combination.</p>
          <div className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="answer">Your answer</label>
              <textarea
                id="answer"
                className="textarea"
                rows={8}
                maxLength={50000}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="link">Link (Google Doc, GitHub, Notion…)</label>
              <input id="link" type="url" className="input" placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="file">File (PDF, Word, PowerPoint, Excel, ZIP or image · max 10 MB)</label>
              <DesktopUploadNotice className="mb-2" />
              <input
                id="file"
                type="file"
                className="block w-full text-sm text-muted file:mr-4 file:rounded-lg file:border-0 file:bg-mist file:px-4 file:py-2 file:text-sm file:font-semibold file:text-deep"
                accept=".pdf,.docx,.pptx,.xlsx,.zip,.png,.jpg,.jpeg,.webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              {submission?.has_file && !file && (
                <p className="mt-1 text-xs text-muted">Leave empty to keep your previously uploaded file.</p>
              )}
            </div>
          </div>
          {error && <p className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">{error}</p>}
          {saved && <p className="mt-4 rounded-lg bg-green-50 px-3.5 py-2.5 text-sm font-medium text-green-700">Submitted! We&apos;ll review it soon.</p>}
          <button type="submit" disabled={busy} className="btn-primary mt-5 disabled:opacity-60">
            {busy ? "Submitting…" : submission ? "Resubmit" : "Submit assignment"}
          </button>
        </form>
      )}
    </div>
  );
}

export type { SubmissionView };
