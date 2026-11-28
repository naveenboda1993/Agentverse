"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DesktopUploadNotice } from "@/components/DesktopUploadNotice";

export function JobApplicationForm({ jobId }: { jobId: number }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setError("");

    const form = e.currentTarget;
    const data = new FormData(form);
    data.set("job_id", String(jobId));

    try {
      const res = await fetch("/api/careers/apply", { method: "POST", body: data });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Something went wrong");
      setStatus("success");
      form.reset();
      setFileName("");
      router.refresh();
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <svg
          className="mx-auto h-12 w-12 text-emerald-500"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M8 12.5l2.5 2.5L16 9.5" />
        </svg>
        <h3 className="mt-4 text-lg font-semibold text-ink">Application received</h3>
        <p className="mt-2 text-sm text-muted">
          Thank you for applying. Our team will review your application and contact you if there is
          a match.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`name-${jobId}`} className="mb-1.5 block text-sm font-medium text-ink">
            Full name *
          </label>
          <input
            id={`name-${jobId}`}
            name="name"
            required
            minLength={2}
            className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink"
            placeholder="Jane Doe"
          />
        </div>
        <div>
          <label htmlFor={`email-${jobId}`} className="mb-1.5 block text-sm font-medium text-ink">
            Email *
          </label>
          <input
            id={`email-${jobId}`}
            name="email"
            type="email"
            required
            className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink"
            placeholder="jane@company.com"
          />
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`phone-${jobId}`} className="mb-1.5 block text-sm font-medium text-ink">
            Phone
          </label>
          <input
            id={`phone-${jobId}`}
            name="phone"
            className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink"
            placeholder="+91 98765 43210"
          />
        </div>
        <div>
          <label
            htmlFor={`portfolio-${jobId}`}
            className="mb-1.5 block text-sm font-medium text-ink"
          >
            Portfolio / LinkedIn
          </label>
          <input
            id={`portfolio-${jobId}`}
            name="portfolio_url"
            type="url"
            className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink"
            placeholder="https://…"
          />
        </div>
      </div>
      <div>
        <label htmlFor={`resume-${jobId}`} className="mb-1.5 block text-sm font-medium text-ink">
          Resume (PDF or DOCX, max 5 MB) *
        </label>
        <DesktopUploadNotice className="mb-2" />
        <input
          id={`resume-${jobId}`}
          name="resume"
          type="file"
          required
          accept=".pdf,.doc,.docx"
          onChange={(e) => setFileName(e.target.files?.[0]?.name || "")}
          className="block w-full cursor-pointer rounded-lg border border-line bg-white text-sm text-muted file:mr-4 file:cursor-pointer file:border-0 file:bg-deep file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-white hover:file:bg-dark"
        />
        {fileName && <p className="mt-1 text-xs text-muted">{fileName}</p>}
      </div>
      <div>
        <label htmlFor={`cover-${jobId}`} className="mb-1.5 block text-sm font-medium text-ink">
          Cover letter
        </label>
        <textarea
          id={`cover-${jobId}`}
          name="cover_letter"
          rows={4}
          className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink"
          placeholder="Tell us briefly why you are a good fit…"
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="btn-primary w-full disabled:opacity-60"
      >
        {status === "submitting" ? "Submitting…" : "Submit Application"}
      </button>
      <p className="text-xs text-muted">
        By submitting, you agree to our{" "}
        <Link href="/privacy-policy" className="font-medium text-deep hover:underline">
          privacy policy
        </Link>
        . Your resume is stored securely and only shared with the hiring team.
      </p>
    </form>
  );
}
