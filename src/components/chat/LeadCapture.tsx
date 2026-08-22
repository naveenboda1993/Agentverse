"use client";

import { useState } from "react";

type Props = {
  onDismiss: () => void;
};

export function LeadCapture({ onDismiss }: Props) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        body: (() => {
          const fd = new FormData();
          fd.append("email", email.trim());
          return fd;
        })(),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error || "Could not subscribe");
        setStatus("error");
        return;
      }
      setStatus("success");
      setEmail("");
    } catch {
      setError("Could not reach the server");
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="mx-3 mb-3 rounded-xl border border-green-200 bg-green-50 p-3 text-center">
        <p className="text-xs font-medium text-green-700">
          Thanks! We will be in touch soon.
        </p>
        <button onClick={onDismiss} className="mt-1 text-[10px] text-green-600 underline">
          Dismiss
        </button>
      </div>
    );
  }

  return (
    <div className="mx-3 mb-3 rounded-xl border border-line bg-mist p-3">
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium text-ink">
          Get a free AI consultation for your business
        </p>
        <button onClick={onDismiss} className="text-muted hover:text-ink" aria-label="Dismiss">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      <form onSubmit={handleSubmit} className="mt-2 flex gap-2">
        <input
          type="email"
          className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-1.5 text-xs text-ink placeholder:text-muted focus:border-deep focus:outline-none"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="shrink-0 rounded-lg bg-deep px-3 py-1.5 text-xs font-medium text-white hover:bg-deep/90 disabled:opacity-60"
        >
          {status === "loading" ? "…" : "Send"}
        </button>
      </form>
      {status === "error" && (
        <p className="mt-1.5 text-[11px] text-red-600">{error}</p>
      )}
    </div>
  );
}
