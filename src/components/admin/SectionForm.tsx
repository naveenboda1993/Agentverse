"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Service, Industry } from "@/types";
import { RichTextEditor } from "./RichTextEditor";

const ICONS = ["agent", "assistant", "spark", "workflow", "code", "globe", "phone", "plug"];

type Item = Service | Industry;

export function SectionForm({
  type,
  item,
}: {
  type: "service" | "industry";
  item?: Item;
}) {
  const router = useRouter();
  const endpoint = type === "service" ? "/api/admin/services" : "/api/admin/industries";
  const back = type === "service" ? "/admin/services" : "/admin/industries";
  const label = type === "service" ? "service" : "industry";

  const [form, setForm] = useState({
    title: item?.title || "",
    slug: item?.slug || "",
    icon: (item as Service)?.icon || "",
    short_description: item?.short_description || "",
    description: item?.description || "",
    status: item?.status || "published",
    sort_order: item?.sort_order ?? 0,
    seo_title: item?.seo_title || "",
    meta_description: item?.meta_description || "",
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
    const url = item ? `${endpoint}/${item.id}` : endpoint;
    const res = await fetch(url, {
      method: item ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, sort_order: Number(form.sort_order) }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || `Could not save ${label}`);
      setLoading(false);
      return;
    }
    router.push(back);
    router.refresh();
  }

  const input = (key: keyof typeof form, fieldLabel: string, placeholder = "", textarea = false) => (
    <div>
      <label className="label">{fieldLabel}</label>
      {textarea ? (
        <textarea
          className="textarea"
          value={form[key] as string}
          onChange={(e) => set(key, e.target.value)}
          placeholder={placeholder}
          rows={key === "description" ? 14 : 3}
        />
      ) : (
        <input
          className="input"
          value={form[key] as string}
          onChange={(e) => set(key, e.target.value)}
          placeholder={placeholder}
        />
      )}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="card max-w-3xl p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {input("title", "Title", type === "service" ? "AI Agents" : "Healthcare")}
        {input("slug", "Slug (leave blank to auto-generate)", type === "service" ? "ai-agents" : "healthcare")}
        {type === "service" && (
          <div>
            <label className="label">Icon</label>
            <select className="select" value={form.icon} onChange={(e) => set("icon", e.target.value)}>
              <option value="">None</option>
              {ICONS.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="label">Status</label>
          <select className="select" value={form.status} onChange={(e) => set("status", e.target.value)}>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        {input("sort_order", "Sort order", "0", false)}
      </div>

      <div className="mt-4 grid gap-4">
        {input("short_description", "Short description", "One sentence shown on listing cards", true)}
        <div>
          <label className="label">Description</label>
          <RichTextEditor
            value={form.description}
            onChange={(v) => set("description", v)}
            placeholder="Write the detailed description…"
          />
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {input("seo_title", "SEO title", "Optional custom title for search engines")}
        {input("meta_description", "Meta description", "Optional summary shown in search results")}
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      <div className="mt-6 flex gap-3">
        <button type="submit" disabled={loading} className="btn-primary disabled:opacity-60">
          {loading ? "Saving…" : item ? "Save changes" : `Create ${label}`}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-outline">
          Cancel
        </button>
      </div>
    </form>
  );
}
