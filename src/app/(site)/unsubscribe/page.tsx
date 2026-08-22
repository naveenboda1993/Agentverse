"use client";

import { useState } from "react";
import Link from "next/link";

export default function UnsubscribePage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await fetch("/api/newsletter/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not unsubscribe");
      } else {
        setSuccess(data.message || "You have been unsubscribed successfully.");
        setEmail("");
      }
    } catch {
      setError("Could not reach the server. Please try again.");
    }
    setLoading(false);
  }

  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center bg-mist px-5 text-center">
      <div className="max-w-md w-full">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">Unsubscribe</h1>
        <p className="mt-4 text-muted">
          Enter your email address to unsubscribe from our newsletter.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <input
            type="email"
            className="input w-full"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Processing…" : "Unsubscribe"}
          </button>
        </form>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
            {error}
          </p>
        )}
        {success && (
          <p className="mt-4 rounded-lg bg-green-50 px-4 py-3 text-sm font-medium text-green-600">
            {success}
          </p>
        )}

        <Link href="/" className="mt-8 inline-block text-sm text-deep hover:underline">
          ← Back to home
        </Link>
      </div>
    </section>
  );
}
