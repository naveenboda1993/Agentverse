"use client";

import { useState } from "react";
import Link from "next/link";
import { siteConfig } from "@/lib/site";

const services = [
  "AI Agents",
  "AI Assistants",
  "Generative AI",
  "Business Automation",
  "AI Integration",
  "Software Development",
  "Web Development",
  "Mobile Development",
  "Other",
];

const budgets = ["Under $5k", "$5k – $15k", "$15k – $50k", "$50k+", "Not sure yet"];
const timelines = ["ASAP", "Within 1 month", "1–3 months", "3+ months", "Just exploring"];

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setError("");
    setFormErrors({});

    const form = e.currentTarget;
    const data = new FormData(form);

    try {
      const res = await fetch("/api/contact", { method: "POST", body: data });
      const json = await res.json();
      if (!res.ok) {
        if (json.fieldErrors) {
          setFormErrors(json.fieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          throw new Error(json.error || "Something went wrong");
        }
        setStatus("error");
        return;
      }
      setStatus("success");
      form.reset();
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-10 text-center">
        <svg
          className="mx-auto h-14 w-14 text-emerald-500"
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
        <h2 className="mt-5 text-xl font-bold text-ink">Message received</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">
          Thank you for reaching out. Our team will get back to you within one business day.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-3xl border border-line bg-white p-8 lg:p-10"
    >
      <h2 className="text-xl font-bold text-ink">Tell us about your project</h2>
      <p className="mt-1 text-sm text-muted">All fields marked * are required.</p>

      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-ink">
            Name *
          </label>
          <input
            id="name"
            name="name"
            required
            className={`w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-ink ${formErrors.name ? "border-red-400" : "border-line"}`}
            placeholder="Your name"
          />
          {formErrors.name && <p className="mt-1 text-xs text-red-600">{formErrors.name}</p>}
        </div>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink">
            Email *
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className={`w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-ink ${formErrors.email ? "border-red-400" : "border-line"}`}
            placeholder="you@company.com"
          />
          {formErrors.email && <p className="mt-1 text-xs text-red-600">{formErrors.email}</p>}
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-ink">
            Phone
          </label>
          <input
            id="phone"
            name="phone"
            className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink"
            placeholder="+91 …"
          />
        </div>
        <div>
          <label htmlFor="company" className="mb-1.5 block text-sm font-medium text-ink">
            Company
          </label>
          <input
            id="company"
            name="company"
            className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink"
            placeholder="Company name"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="service" className="mb-1.5 block text-sm font-medium text-ink">
            Service of interest
          </label>
          <select
            id="service"
            name="service"
            className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink"
          >
            <option value="">Select a service…</option>
            {services.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="budget" className="mb-1.5 block text-sm font-medium text-ink">
            Budget
          </label>
          <select
            id="budget"
            name="budget"
            className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink"
          >
            <option value="">Select a range…</option>
            {budgets.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="timeline" className="mb-1.5 block text-sm font-medium text-ink">
          Timeline
        </label>
        <select
          id="timeline"
          name="timeline"
          className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink"
        >
          <option value="">Select a timeline…</option>
          {timelines.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-5">
        <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-ink">
          Message *
        </label>
        <textarea
          id="message"
          name="message"
          required
          minLength={10}
          rows={5}
          className={`w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-ink ${formErrors.message ? "border-red-400" : "border-line"}`}
          placeholder="What would you like to automate or build?"
        />
        {formErrors.message && <p className="mt-1 text-xs text-red-600">{formErrors.message}</p>}
      </div>

      <label className="mt-5 flex items-start gap-3 text-sm text-muted">
        <input
          type="checkbox"
          name="consent"
          required
          className="mt-0.5 h-4 w-4 rounded border-line accent-[#0a3d91]"
        />
        <span>
          I agree to the{" "}
          <Link href="/privacy-policy" className="font-medium text-deep hover:underline">
            privacy policy
          </Link>{" "}
          and consent to AgentVerse Technologies contacting me about my enquiry. *
        </span>
      </label>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="btn-primary mt-7 w-full disabled:opacity-60"
      >
        {status === "submitting" ? "Sending…" : "Send Message"}
      </button>
    </form>
  );
}

export function NewsletterForm() {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setError("");
    const form = e.currentTarget;
    const data = new FormData(form);
    try {
      const res = await fetch("/api/newsletter", { method: "POST", body: data });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Something went wrong");
      setStatus("success");
      form.reset();
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  if (status === "success") {
    return (
      <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        You are subscribed. We send useful AI insights, nothing spammy.
      </p>
    );
  }

  return (
    <div className="w-full max-w-sm">
      <form onSubmit={onSubmit} noValidate className="flex w-full gap-2">
        <input
          type="email"
          name="email"
          required
          placeholder="you@company.com"
          aria-label="Email address"
          className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={status === "submitting"}
          className="btn-primary shrink-0 px-5 py-2.5 disabled:opacity-60"
        >
          {status === "submitting" ? "…" : "Subscribe"}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function ContactInfo() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-ink">Prefer to talk directly?</h2>
        <p className="mt-2 text-sm text-muted">
          Email us anytime. We usually reply within one business day.
        </p>
        <a
          href={`mailto:${siteConfig.email}`}
          className="mt-3 inline-block font-semibold text-deep hover:underline"
        >
          {siteConfig.email}
        </a>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div className="rounded-2xl border border-line bg-white p-5">
          <h3 className="text-sm font-semibold text-ink">AI Agents & Assistants</h3>
          <p className="mt-1 text-sm text-muted">Automate support, sales, and operations.</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <h3 className="text-sm font-semibold text-ink">Business Automation</h3>
          <p className="mt-1 text-sm text-muted">Connect CRM, email, calendar, and documents.</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <h3 className="text-sm font-semibold text-ink">Custom Software</h3>
          <p className="mt-1 text-sm text-muted">Web, mobile, and SaaS products.</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <h3 className="text-sm font-semibold text-ink">AI Integration</h3>
          <p className="mt-1 text-sm text-muted">Add AI to your existing systems safely.</p>
        </div>
      </div>
    </div>
  );
}
