"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DesktopUploadNotice } from "@/components/DesktopUploadNotice";
import type { Course } from "@/lib/lms/types";
import { RichTextEditor } from "../RichTextEditor";

export function CourseForm({ course }: { course?: Course }) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: course?.title || "",
    slug: course?.slug || "",
    subtitle: course?.subtitle || "",
    description: course?.description || "",
    what_you_learn: course?.what_you_learn || "",
    thumbnail_url: course?.thumbnail_url || "",
    category: course?.category || "",
    level: course?.level || "beginner",
    duration_label: course?.duration_label || "",
    instructor_name: course?.instructor_name || "",
    instructor_bio: course?.instructor_bio || "",
    status: course?.status || "draft",
    is_featured: !!course?.is_featured,
    certificate_enabled: course ? !!course.certificate_enabled : true,
    sort_order: course?.sort_order ?? 0,
    seo_title: course?.seo_title || "",
    meta_description: course?.meta_description || "",
  });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }

  async function uploadThumb(file: File) {
    setUploading(true);
    setError("");
    const fd = new FormData();
    fd.set("file", file);
    fd.set("alt_text", form.title || file.name);
    const res = await fetch("/api/admin/media", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    setUploading(false);
    if (!res.ok) {
      setError(data.error || "Upload failed");
      return;
    }
    set("thumbnail_url", data.url);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch(course ? `/api/admin/courses/${course.id}` : "/api/admin/courses", {
      method: course ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, sort_order: Number(form.sort_order) || 0 }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Could not save course");
      return;
    }
    if (!course) {
      router.push(`/admin/courses/${data.id}`);
    } else {
      setSaved(true);
    }
    router.refresh();
  }

  const text = (key: keyof typeof form, label: string, placeholder = "") => (
    <div>
      <label className="label">{label}</label>
      <input
        className="input"
        value={form[key] as string}
        placeholder={placeholder}
        onChange={(e) => set(key, e.target.value as never)}
      />
    </div>
  );

  return (
    <form onSubmit={submit} className="card max-w-4xl p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {text("title", "Title", "AI Agents Fundamentals")}
        {text("slug", "Slug (blank = auto)", "ai-agents-fundamentals")}
        <div className="sm:col-span-2">{text("subtitle", "Subtitle", "One sentence shown on course cards")}</div>
        {text("category", "Category", "AI Agents")}
        <div>
          <label className="label">Level</label>
          <select className="select" value={form.level} onChange={(e) => set("level", e.target.value as typeof form.level)}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
        {text("duration_label", "Duration label", "e.g. 6 hours (blank = sum of lessons)")}
        <div>
          <label className="label">Status</label>
          <select className="select" value={form.status} onChange={(e) => set("status", e.target.value as typeof form.status)}>
            <option value="draft">Draft (hidden)</option>
            <option value="published">Published</option>
          </select>
        </div>
      </div>

      <div className="mt-4">
        <label className="label">Thumbnail</label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            className="input flex-1"
            value={form.thumbnail_url}
            placeholder="/uploads/media/… or https://…"
            onChange={(e) => set("thumbnail_url", e.target.value)}
          />
          <label className="btn-outline cursor-pointer whitespace-nowrap">
            {uploading ? "Uploading…" : "Upload image"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && uploadThumb(e.target.files[0])}
            />
          </label>
        </div>
        <p className="mt-1 text-xs text-muted">16:9 image, e.g. 1280×720.</p>
        <DesktopUploadNotice className="mt-2" />
      </div>

      <div className="mt-4 grid gap-4">
        <div>
          <label className="label">What learners will achieve (one per line)</label>
          <textarea
            className="textarea"
            rows={4}
            value={form.what_you_learn}
            onChange={(e) => set("what_you_learn", e.target.value)}
          />
        </div>
        <div>
          <label className="label">About this course</label>
          <RichTextEditor value={form.description} onChange={(v) => set("description", v)} placeholder="Describe the course…" />
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {text("instructor_name", "Instructor name", "AgentVerse Team")}
        {text("sort_order", "Sort order", "0")}
        <div className="sm:col-span-2">
          <label className="label">Instructor bio</label>
          <textarea className="textarea" rows={3} value={form.instructor_bio} onChange={(e) => set("instructor_bio", e.target.value)} />
        </div>
        {text("seo_title", "SEO title")}
        {text("meta_description", "Meta description")}
      </div>

      <div className="mt-5 flex flex-wrap gap-6 text-sm text-ink">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={form.is_featured} onChange={(e) => set("is_featured", e.target.checked)} />
          Featured (shown first)
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.certificate_enabled}
            onChange={(e) => set("certificate_enabled", e.target.checked)}
          />
          Issue certificate on completion
        </label>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">{error}</p>}
      {saved && <p className="mt-4 rounded-lg bg-green-50 px-3.5 py-2.5 text-sm font-medium text-green-700">Saved.</p>}

      <div className="mt-6 flex gap-3">
        <button type="submit" disabled={loading} className="btn-primary disabled:opacity-60">
          {loading ? "Saving…" : course ? "Save course" : "Create course"}
        </button>
      </div>
    </form>
  );
}
