"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { EducationalArticle } from "@/types";
import { RichTextEditor } from "./RichTextEditor";

export function LearnForm({ article }: { article?: EducationalArticle }) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: article?.title || "",
    slug: article?.slug || "",
    category: article?.category || "",
    excerpt: article?.excerpt || "",
    content: article?.content || "",
    status: article?.status || "draft",
    seo_title: (article as EducationalArticle & { seo_title?: string })?.seo_title || "",
    meta_description: (article as EducationalArticle & { meta_description?: string })?.meta_description || "",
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
    const url = article ? `/api/admin/learn/${article.id}` : "/api/admin/learn";
    const res = await fetch(url, {
      method: article ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save article");
      setLoading(false);
      return;
    }
    router.push("/admin/learn");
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
          rows={key === "content" ? 18 : 4}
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
        {input("title", "Title", "How to build your first AI agent")}
        {input("slug", "Slug (leave blank to auto-generate)", "how-to-build-an-ai-agent")}
        {input("category", "Category", "AI Agents / Automation / Generative AI…")}
        <div>
          <label className="label">Status</label>
          <select className="select" value={form.status} onChange={(e) => set("status", e.target.value)}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>
      </div>

      <div className="mt-4 grid gap-4">
        {input("excerpt", "Excerpt", "One or two sentence summary", true)}
        <div>
          <label className="label">Content</label>
          <RichTextEditor
            value={form.content}
            onChange={(v) => set("content", v)}
            placeholder="Write the article body…"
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
          {loading ? "Saving…" : article ? "Save changes" : "Create article"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-outline">
          Cancel
        </button>
      </div>
    </form>
  );
}
