"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CaseStudy } from "@/types";
import { RichTextEditor } from "./RichTextEditor";

export function CaseStudyForm({ caseStudy }: { caseStudy?: CaseStudy }) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: caseStudy?.title || "",
    slug: caseStudy?.slug || "",
    client: caseStudy?.client || "",
    industry: caseStudy?.industry || "",
    summary: caseStudy?.summary || "",
    challenge: caseStudy?.challenge || "",
    solution: caseStudy?.solution || "",
    technology: caseStudy?.technology || "",
    architecture: caseStudy?.architecture || "",
    implementation: caseStudy?.implementation || "",
    results: caseStudy?.results || "",
    lessons: caseStudy?.lessons || "",
    status: caseStudy?.status || "draft",
    seo_title: (caseStudy as CaseStudy & { seo_title?: string })?.seo_title || "",
    meta_description: (caseStudy as CaseStudy & { meta_description?: string })?.meta_description || "",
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
    const url = caseStudy ? `/api/admin/case-studies/${caseStudy.id}` : "/api/admin/case-studies";
    const res = await fetch(url, {
      method: caseStudy ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save case study");
      setLoading(false);
      return;
    }
    router.push("/admin/case-studies");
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
          rows={key === "summary" ? 3 : 8}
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
        {input("title", "Title", "AI customer support for a retail chain")}
        {input("slug", "Slug (leave blank to auto-generate)", "retail-ai-support")}
        {input("client", "Client", "Company / brand name")}
        {input("industry", "Industry", "Retail / Finance / Healthcare…")}
        {input("summary", "Summary", "Short result summary for listing cards", true)}
        <div>
          <label className="label">Status</label>
          <select className="select" value={form.status} onChange={(e) => set("status", e.target.value)}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>
      </div>

      <div className="mt-4 grid gap-4">
        <div>
          <label className="label">Challenge</label>
          <RichTextEditor value={form.challenge} onChange={(v) => set("challenge", v)} placeholder="The problem the client faced" />
        </div>
        <div>
          <label className="label">Solution</label>
          <RichTextEditor value={form.solution} onChange={(v) => set("solution", v)} placeholder="What we built and how" />
        </div>
        <div>
          <label className="label">Technology</label>
          <RichTextEditor value={form.technology} onChange={(v) => set("technology", v)} placeholder="Stack and tools used" />
        </div>
        <div>
          <label className="label">Architecture</label>
          <RichTextEditor value={form.architecture} onChange={(v) => set("architecture", v)} placeholder="System architecture overview" />
        </div>
        <div>
          <label className="label">Implementation</label>
          <RichTextEditor value={form.implementation} onChange={(v) => set("implementation", v)} placeholder="Delivery and rollout" />
        </div>
        <div>
          <label className="label">Results</label>
          <RichTextEditor value={form.results} onChange={(v) => set("results", v)} placeholder="Outcomes, metrics, impact" />
        </div>
        <div>
          <label className="label">Lessons</label>
          <RichTextEditor value={form.lessons} onChange={(v) => set("lessons", v)} placeholder="What we learned" />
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
          {loading ? "Saving…" : caseStudy ? "Save changes" : "Create case study"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-outline">
          Cancel
        </button>
      </div>
    </form>
  );
}
