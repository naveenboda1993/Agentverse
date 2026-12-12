"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const FIELDS: { key: string; label: string; textarea?: boolean }[] = [
  { key: "site_name", label: "Site name" },
  { key: "tagline", label: "Tagline" },
  { key: "contact_email", label: "Contact email" },
  { key: "contact_phone", label: "Contact phone (shown in footer, contact page and schema)" },
  { key: "whatsapp_number", label: "WhatsApp number (with country code, e.g. +91…)" },
  { key: "headquarters", label: "Headquarters" },
  { key: "newsletter_blurb", label: "Newsletter blurb", textarea: true },
  { key: "footer_about", label: "Footer about text", textarea: true },
  { key: "ga_measurement_id", label: "GA4 Measurement ID" },
  { key: "meta_keywords", label: "Meta keywords", textarea: true },
];

export function SettingsForm({ initial }: { initial: Record<string, string> }) {
  const router = useRouter();
  const [form, setForm] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const f of FIELDS) out[f.key] = initial[f.key] || "";
    return out;
  });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setSaved(true);
        router.refresh();
        setTimeout(() => setSaved(false), 2500);
      } else {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error || `Could not save settings (HTTP ${res.status})`);
      }
    } catch {
      setError("Network error: settings were not saved");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card max-w-2xl p-6">
      <div className="grid gap-4">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className="label">{f.label}</label>
            {f.textarea ? (
              <textarea
                className="textarea min-h-16"
                value={form[f.key]}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              />
            ) : (
              <input
                className="input"
                value={form[f.key]}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              />
            )}
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-3">
        <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">
          {saving ? "Saving…" : "Save settings"}
        </button>
        {saved && <p className="text-sm font-medium text-green-600">Saved ✓</p>}
        {error && <p className="text-sm font-medium text-red-600">{error}</p>}
      </div>
    </form>
  );
}
