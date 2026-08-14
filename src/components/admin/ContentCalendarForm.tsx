"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Entry = {
  id: number;
  content_title: string;
  target_keyword: string | null;
  content_type: string | null;
  category: string | null;
  author_id: number | null;
  publish_date: string | null;
  status: string;
  seo_score: number | null;
  aeo_status: string;
  geo_status: string;
  internal_links: string | null;
  external_references: string | null;
};

const STATUSES = ["idea", "draft", "in_progress", "review", "scheduled", "published"];
const TYPES = ["Blog", "Case Study", "Learning Article", "Service Page", "Industry Page", "Page", "Video", "Newsletter"];
const CATEGORIES = ["AI Agents", "AI Assistants", "Generative AI", "Business Automation", "AI Integration", "Software Development"];

export function ContentCalendarForm({
  entry,
  users,
}: {
  entry?: Entry;
  users: { id: number; name: string }[];
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    content_title: entry?.content_title || "",
    target_keyword: entry?.target_keyword || "",
    content_type: entry?.content_type || "Blog",
    category: entry?.category || "",
    author_id: entry?.author_id || "",
    publish_date: entry?.publish_date ? entry.publish_date.slice(0, 10) : "",
    status: entry?.status || "idea",
    seo_score: entry?.seo_score ?? "",
    aeo_status: entry?.aeo_status || "not_started",
    geo_status: entry?.geo_status || "not_started",
    internal_links: entry?.internal_links || "",
    external_references: entry?.external_references || "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string | number) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const url = entry ? `/api/admin/content-calendar?id=${entry.id}` : "/api/admin/content-calendar";
    const res = await fetch(url, {
      method: entry ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        author_id: form.author_id ? Number(form.author_id) : undefined,
        seo_score: form.seo_score === "" ? undefined : Number(form.seo_score),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save entry");
      setLoading(false);
      return;
    }
    router.push("/admin/content-calendar");
    router.refresh();
  }

  const text = (key: keyof typeof form, fieldLabel: string, placeholder = "") => (
    <div>
      <label className="label">{fieldLabel}</label>
      <input
        className="input"
        value={form[key] as string}
        onChange={(e) => set(key, e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="card max-w-3xl p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {text("content_title", "Content title", "The topic / working title")}
        {text("target_keyword", "Target keyword", "Primary SEO keyword")}
        <div>
          <label className="label">Content type</label>
          <select className="select" value={form.content_type} onChange={(e) => set("content_type", e.target.value)}>
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Category</label>
          <select className="select" value={form.category} onChange={(e) => set("category", e.target.value)}>
            <option value="">Select…</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Author</label>
          <select className="select" value={form.author_id} onChange={(e) => set("author_id", e.target.value)}>
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
        {text("publish_date", "Publish date", "YYYY-MM-DD")}
        <div>
          <label className="label">Status</label>
          <select className="select" value={form.status} onChange={(e) => set("status", e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        {text("seo_score", "SEO score (0–100)", "e.g. 75")}
        <div>
          <label className="label">AEO status</label>
          <select className="select" value={form.aeo_status} onChange={(e) => set("aeo_status", e.target.value)}>
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div>
          <label className="label">GEO status</label>
          <select className="select" value={form.geo_status} onChange={(e) => set("geo_status", e.target.value)}>
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </div>
        {text("internal_links", "Internal links", "URLs to link within the content")}
        {text("external_references", "External references", "Source / reference URLs")}
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      <div className="mt-6 flex gap-3">
        <button type="submit" disabled={loading} className="btn-primary disabled:opacity-60">
          {loading ? "Saving…" : entry ? "Save changes" : "Create entry"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-outline">
          Cancel
        </button>
      </div>
    </form>
  );
}
