"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type PageRecord = {
  id: number;
  title: string;
  slug: string;
  content: string | null;
  template: string;
  status: string;
  seo_title?: string;
  meta_description?: string;
};

export function PageForm({ page }: { page?: PageRecord }) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: page?.title || "",
    slug: page?.slug || "",
    content: page?.content || "",
    template: page?.template || "default",
    status: page?.status || "draft",
    seo_title: page?.seo_title || "",
    meta_description: page?.meta_description || "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const url = page ? `/api/admin/pages/${page.id}` : "/api/admin/pages";
    const res = await fetch(url, {
      method: page ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save page");
      setLoading(false);
      return;
    }
    router.push("/admin/pages");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="card max-w-3xl p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Title</label>
          <input
            className="input"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="About our team"
          />
        </div>
        <div>
          <label className="label">Slug (leave blank to auto-generate)</label>
          <input
            className="input"
            value={form.slug}
            onChange={(e) => set("slug", e.target.value)}
            placeholder="about-our-team"
          />
        </div>
        <div>
          <label className="label">Status</label>
          <select className="select" value={form.status} onChange={(e) => set("status", e.target.value)}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>
        <div>
          <label className="label">Template</label>
          <select className="select" value={form.template} onChange={(e) => set("template", e.target.value)}>
            <option value="default">Default</option>
            <option value="full">Full width</option>
          </select>
        </div>
      </div>

      <div className="mt-4">
        <label className="label">Content (Markdown)</label>
        <textarea
          className="textarea"
          rows={18}
          value={form.content}
          onChange={(e) => set("content", e.target.value)}
          placeholder={"## Heading\n\nWrite the page body using Markdown.\n\nPages render at /pages/[slug]."}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">SEO title</label>
          <input
            className="input"
            value={form.seo_title}
            onChange={(e) => set("seo_title", e.target.value)}
            placeholder="Optional custom title"
          />
        </div>
        <div>
          <label className="label">Meta description</label>
          <input
            className="input"
            value={form.meta_description}
            onChange={(e) => set("meta_description", e.target.value)}
            placeholder="Optional summary"
          />
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      <div className="mt-6 flex gap-3">
        <button type="submit" disabled={loading} className="btn-primary disabled:opacity-60">
          {loading ? "Saving…" : page ? "Save changes" : "Create page"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-outline">
          Cancel
        </button>
      </div>
    </form>
  );
}
