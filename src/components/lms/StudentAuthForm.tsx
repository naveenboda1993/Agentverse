"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function StudentAuthForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", consent: false });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isRegister = mode === "register";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/students/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isRegister ? form : { email: form.email, password: form.password }
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        setLoading(false);
        return;
      }
      router.push(next);
      router.refresh();
    } catch {
      setError("Could not reach the server");
      setLoading(false);
    }
  }

  const other = isRegister ? "/login" : "/register";
  const otherHref = `${other}${next !== "/dashboard" ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-white p-7 shadow-sm sm:p-8">
      <div className="space-y-4">
        {isRegister && (
          <div>
            <label className="label" htmlFor="name">Full name</label>
            <input
              id="name"
              className="input"
              autoComplete="name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            className="input"
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className="input"
            autoComplete={isRegister ? "new-password" : "current-password"}
            minLength={isRegister ? 8 : undefined}
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          {isRegister && <p className="mt-1 text-xs text-muted">At least 8 characters.</p>}
        </div>
        {isRegister && (
          <label className="flex items-start gap-2.5 text-sm text-muted">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-line"
              checked={form.consent}
              onChange={(e) => setForm({ ...form, consent: e.target.checked })}
              required
            />
            <span>
              I agree to the{" "}
              <Link href="/terms" className="font-medium text-deep underline">terms</Link> and{" "}
              <Link href="/privacy-policy" className="font-medium text-deep underline">privacy policy</Link>.
            </span>
          </label>
        )}
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">{error}</p>
      )}

      <button type="submit" disabled={loading} className="btn-primary mt-6 w-full disabled:opacity-60">
        {loading ? "Please wait…" : isRegister ? "Create free account" : "Sign in"}
      </button>

      <p className="mt-5 text-center text-sm text-muted">
        {isRegister ? "Already have an account?" : "New here?"}{" "}
        <Link href={otherHref} className="font-semibold text-deep hover:underline">
          {isRegister ? "Sign in" : "Create a free account"}
        </Link>
      </p>
    </form>
  );
}
