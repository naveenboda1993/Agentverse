"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CareerJob } from "@/types";
import { RichTextEditor } from "./RichTextEditor";

const EMPTY = {
  title: "",
  department: "",
  location: "",
  employment_type: "",
  experience: "",
  skills: "",
  description: "",
  responsibilities: "",
  requirements: "",
  application_deadline: "",
  is_active: 1,
};

type JobFormProps = {
  job?: CareerJob;
};

export function JobForm({ job }: JobFormProps) {
  const router = useRouter();
  const [form, setForm] = useState(
    job
      ? {
          title: job.title || "",
          department: job.department || "",
          location: job.location || "",
          employment_type: job.employment_type || "",
          experience: job.experience || "",
          skills: job.skills || "",
          description: job.description || "",
          responsibilities: job.responsibilities || "",
          requirements: job.requirements || "",
          application_deadline: job.application_deadline
            ? new Date(job.application_deadline).toISOString().slice(0, 10)
            : "",
          is_active: job.is_active ? 1 : 0,
        }
      : EMPTY
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set<K extends keyof typeof EMPTY>(key: K, value: string | number) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const url = job ? `/api/admin/jobs?id=${job.id}` : "/api/admin/jobs";
    const res = await fetch(url, {
      method: job ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        is_active: Number(form.is_active),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save job");
      setLoading(false);
      return;
    }
    router.push("/admin/careers");
    router.refresh();
  }

  const input = (key: keyof typeof EMPTY, label: string, placeholder = "", textarea = false) => (
    <div>
      <label className="label">{label}</label>
      {textarea ? (
        <textarea
          className="textarea"
          value={form[key] as string}
          onChange={(e) => set(key, e.target.value)}
          placeholder={placeholder}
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
        {input("title", "Title", "Senior AI Engineer", false)}
        {input("department", "Department", "Engineering")}
        {input("location", "Location", "Remote / Bengaluru")}
        <div>
          <label className="label">Employment type</label>
          <select
            className="select"
            value={form.employment_type as string}
            onChange={(e) => set("employment_type", e.target.value)}
          >
            <option value="">Select…</option>
            <option value="Full-time">Full-time</option>
            <option value="Part-time">Part-time</option>
            <option value="Contract">Contract</option>
            <option value="Internship">Internship</option>
          </select>
        </div>
        {input("experience", "Experience", "3+ years")}
        {input("skills", "Skills (comma separated)", "Python, LangChain, React")}
        {input("application_deadline", "Application deadline", "", false)}
      </div>

      <div className="mt-4 grid gap-4">
        <div>
          <label className="label">Description</label>
          <RichTextEditor value={form.description} onChange={(v) => set("description", v)} placeholder="Write a short intro for the role" />
        </div>
        <div>
          <label className="label">Responsibilities</label>
          <RichTextEditor value={form.responsibilities} onChange={(v) => set("responsibilities", v)} placeholder="Key responsibilities for this role" />
        </div>
        <div>
          <label className="label">Requirements</label>
          <RichTextEditor value={form.requirements} onChange={(v) => set("requirements", v)} placeholder="Required skills and qualifications" />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <input
          id="is_active"
          type="checkbox"
          checked={Boolean(form.is_active)}
          onChange={(e) => set("is_active", e.target.checked ? 1 : 0)}
          className="h-4 w-4 accent-deep"
        />
        <label htmlFor="is_active" className="text-sm font-medium text-ink">
          Active (visible on careers page)
        </label>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      <div className="mt-6 flex gap-3">
        <button type="submit" disabled={loading} className="btn-primary disabled:opacity-60">
          {loading ? "Saving…" : job ? "Save changes" : "Create job"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-outline">
          Cancel
        </button>
      </div>
    </form>
  );
}
