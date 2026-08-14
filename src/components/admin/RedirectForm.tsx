"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Redirect = {
  id: number;
  source: string;
  destination: string;
  status_code: number;
  is_active: number;
};

export function RedirectForm({ redirect }: { redirect?: Redirect }) {
  const router = useRouter();
  const [form, setForm] = useState({
    source: redirect?.source || "",
    destination: redirect?.destination || "",
    status_code: redirect?.status_code || 301,
    is_active: redirect?.is_active ?? 1,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string | number) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const url = redirect ? `/api/admin/redirects?id=${redirect.id}` : "/api/admin/redirects";
    const res = await fetch(url, {
      method: redirect ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, status_code: Number(form.status_code) }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save redirect");
      setLoading(false);
      return;
    }
    router.push("/admin/redirects");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="card max-w-3xl p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Source path</label>
          <input
            className="input"
            value={form.source}
            onChange={(e) => set("source", e.target.value)}
            placeholder="/old-page"
          />
        </div>
        <div>
          <label className="label">Destination URL</label>
          <input
            className="input"
            value={form.destination}
            onChange={(e) => set("destination", e.target.value)}
            placeholder="/new-page"
          />
        </div>
        <div>
          <label className="label">Status code</label>
          <select
            className="select"
            value={form.status_code}
            onChange={(e) => set("status_code", Number(e.target.value))}
          >
            <option value={301}>301 — Moved permanently</option>
            <option value={302}>302 — Found (temporary)</option>
          </select>
        </div>
        <div className="flex items-end gap-2 pb-1">
          <input
            id="is_active"
            type="checkbox"
            checked={Boolean(form.is_active)}
            onChange={(e) => set("is_active", e.target.checked ? 1 : 0)}
            className="h-4 w-4 accent-deep"
          />
          <label htmlFor="is_active" className="text-sm font-medium text-ink">
            Active
          </label>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      <div className="mt-6 flex gap-3">
        <button type="submit" disabled={loading} className="btn-primary disabled:opacity-60">
          {loading ? "Saving…" : redirect ? "Save changes" : "Create redirect"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-outline">
          Cancel
        </button>
      </div>
    </form>
  );
}
