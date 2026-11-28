"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DesktopUploadNotice } from "@/components/DesktopUploadNotice";

export type MediaItem = {
  id: number;
  url: string;
  filename: string;
  alt_text: string | null;
  mime_type: string;
  size_bytes: number;
  created_at: string;
};

export function MediaManager({ initialMedia }: { initialMedia: MediaItem[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [media, setMedia] = useState(initialMedia);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const visible = media.filter((m) => m.filename.toLowerCase().includes(filter.toLowerCase()));

  async function handleUpload(file: File) {
    setUploading(true);
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("alt_text", file.name.replace(/\.[^.]+$/, ""));
    const res = await fetch("/api/admin/media", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Upload failed");
      setUploading(false);
      return;
    }
    router.refresh();
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      prompt("Copy this URL:", url);
    }
  }

  async function handleDelete(id: number, filename: string) {
    if (!window.confirm(`Delete "${filename}"?`)) return;
    await fetch(`/api/admin/media?id=${id}`, { method: "DELETE" });
    setMedia((prev) => prev.filter((m) => m.id !== id));
    router.refresh();
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <DesktopUploadNotice className="w-full" />
        <input
          type="file"
          ref={fileRef}
          accept="image/*,.pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleUpload(f);
          }}
        />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="btn-primary disabled:opacity-60"
        >
          {uploading ? "Uploading…" : "↑ Upload"}
        </button>
        <input
          className="input max-w-56"
          placeholder="Filter by filename…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        {error && <p className="text-sm font-medium text-red-600">{error}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {visible.length === 0 && (
          <p className="col-span-full card p-8 text-center text-sm text-muted">
            No files yet. Upload your first image.
          </p>
        )}
        {visible.map((m) => (
          <div key={m.id} className="card group overflow-hidden">
            <div className="flex h-36 items-center justify-center bg-mist">
              {m.mime_type.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={m.url}
                  alt={m.alt_text || m.filename}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-xs font-semibold text-muted">PDF</span>
              )}
            </div>
            <div className="p-3">
              <p className="truncate text-xs font-medium text-ink">{m.filename}</p>
              <p className="mt-0.5 text-[11px] text-muted">{(m.size_bytes / 1024).toFixed(0)} KB</p>
              <div className="mt-2 flex gap-1.5">
                <button
                  onClick={() => copy(m.url)}
                  className="flex-1 rounded-lg bg-mist px-2 py-1 text-xs font-medium text-deep hover:bg-line"
                >
                  {copied === m.url ? "Copied ✓" : "Copy URL"}
                </button>
                <button
                  onClick={() => handleDelete(m.id, m.filename)}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Del
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
