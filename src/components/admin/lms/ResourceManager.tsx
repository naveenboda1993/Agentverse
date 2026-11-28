"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DesktopUploadNotice } from "@/components/DesktopUploadNotice";
import type { LessonResource } from "@/lib/lms/types";
import { formatBytes } from "@/lib/lms/format";

export function ResourceManager({ lessonId, resources }: { lessonId: number; resources: LessonResource[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [inputKey, setInputKey] = useState(0);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const fd = new FormData();
    fd.set("title", title);
    if (file) fd.set("file", file);
    else fd.set("url", url);
    const res = await fetch(`/api/admin/lessons/${lessonId}/resources`, { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not add resource");
      return;
    }
    setTitle("");
    setUrl("");
    setFile(null);
    setInputKey((k) => k + 1);
    router.refresh();
  }

  async function remove(id: number) {
    if (!window.confirm("Remove this resource?")) return;
    const res = await fetch(`/api/admin/lessons/${lessonId}/resources?resourceId=${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  }

  return (
    <div className="card max-w-4xl p-6">
      <h2 className="text-lg font-semibold text-ink">Downloadable resources</h2>
      <p className="text-xs text-muted">Slides, PDFs, starter files or links. Only enrolled learners can download them.</p>
      <ul className="mt-4 divide-y divide-line">
        {resources.length === 0 && <li className="py-3 text-sm text-muted">No resources yet.</li>}
        {resources.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <span className="min-w-0 truncate text-ink">
              {r.title}
              <span className="ml-2 text-xs text-muted">{r.external_url ? "link" : formatBytes(r.size_bytes)}</span>
            </span>
            <span className="flex shrink-0 gap-2">
              <a href={`/api/lms/resources/${r.id}`} target="_blank" rel="noreferrer" className="rounded-md px-2 py-1 text-xs font-medium text-deep hover:bg-mist">
                Open
              </a>
              <button type="button" onClick={() => remove(r.id)} className="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50">
                Remove
              </button>
            </span>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
        <input className="input" placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="input" placeholder="…or paste a link (https://)" value={url} disabled={!!file} onChange={(e) => setUrl(e.target.value)} />
        <DesktopUploadNotice className="sm:col-span-2" />
        <input
          key={inputKey}
          type="file"
          className="block text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-mist file:px-4 file:py-2 file:text-sm file:font-semibold file:text-deep"
          accept=".pdf,.docx,.pptx,.xlsx,.zip,.png,.jpg,.jpeg,.webp,.gif"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
        <button className="btn-primary disabled:opacity-60" disabled={busy || (!file && !url.trim())}>
          {busy ? "Uploading…" : "Add resource"}
        </button>
      </form>
      {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}
    </div>
  );
}
