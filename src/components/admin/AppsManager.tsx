"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export type SentNotification = {
  id: number;
  title: string;
  body: string;
  link_path: string | null;
  audience: string;
  status: string;
  sent_count: number;
  failed_count: number;
  error_message: string | null;
  created_at: string | Date;
  sent_at: string | Date | null;
};

type Config = Record<string, string>;

const AUDIENCES = [
  { value: "all", label: "Mobile and desktop apps" },
  { value: "mobile", label: "Mobile app only" },
  { value: "desktop", label: "Desktop app only" },
] as const;

const PLATFORMS = [
  { key: "android", label: "Android", hint: "Google Play listing" },
  { key: "ios", label: "iPhone / iPad", hint: "App Store listing" },
  { key: "desktop", label: "Desktop", hint: "Download page" },
] as const;

function formatWhen(value: string | Date | null): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export function AppsManager({
  initialHistory,
  devices,
  initialConfig,
  canEditConfig,
}: {
  initialHistory: SentNotification[];
  devices: { android: number; ios: number };
  initialConfig: Config;
  canEditConfig: boolean;
}) {
  const router = useRouter();

  // --- Compose -------------------------------------------------------------
  const [form, setForm] = useState({ title: "", body: "", path: "", audience: "all" });
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sendResult, setSendResult] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setSendError("");
    setSendResult("");
    const target = AUDIENCES.find((a) => a.value === form.audience)?.label.toLowerCase();
    if (!window.confirm(`Send "${form.title}" to ${target}? This can't be undone.`)) return;

    setSending(true);
    try {
      const res = await fetch("/api/admin/apps/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        sent?: number;
        failed?: number;
      };
      if (!res.ok) {
        setSendError(data.error || "Could not send the notification.");
        return;
      }
      const parts: string[] = [];
      if (form.audience !== "desktop") {
        parts.push(`Delivered to ${data.sent ?? 0} phone${data.sent === 1 ? "" : "s"}`);
        if (data.failed) parts.push(`${data.failed} failed`);
      }
      if (form.audience !== "mobile") parts.push("desktop apps will show it within 15 minutes");
      setSendResult(`Sent. ${parts.join(", ")}.`);
      setForm({ title: "", body: "", path: "", audience: form.audience });
      router.refresh();
    } catch {
      setSendError("Could not reach the server. Please try again.");
    } finally {
      setSending(false);
    }
  }

  // --- Release settings ----------------------------------------------------
  const [config, setConfig] = useState<Config>(initialConfig);
  const [saving, setSaving] = useState(false);
  const [configMessage, setConfigMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function saveConfig(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setConfigMessage(null);
    try {
      const res = await fetch("/api/admin/apps/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; config?: Config };
      if (!res.ok) {
        setConfigMessage({ ok: false, text: data.error || "Could not save." });
        return;
      }
      if (data.config) setConfig(data.config);
      setConfigMessage({ ok: true, text: "Saved. Apps pick up the change within 5 minutes." });
    } catch {
      setConfigMessage({ ok: false, text: "Could not reach the server. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  const setField = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setConfig((c) => ({ ...c, [key]: e.target.value }));

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm text-muted">Android devices</p>
          <p className="mt-1 text-2xl font-semibold text-ink">{devices.android}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-muted">iPhone / iPad devices</p>
          <p className="mt-1 text-2xl font-semibold text-ink">{devices.ios}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-muted">Desktop apps</p>
          <p className="mt-1 text-sm text-ink">Check for new notifications every 15 minutes</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <form onSubmit={send} className="card h-fit p-5">
          <h2 className="mb-4 text-base font-semibold text-ink">Send a notification</h2>
          <div className="mb-4">
            <label className="label" htmlFor="push-title">Title</label>
            <input
              id="push-title"
              className="input"
              maxLength={80}
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="New article: AI agents for clinics"
            />
          </div>
          <div className="mb-4">
            <label className="label" htmlFor="push-body">Message</label>
            <textarea
              id="push-body"
              className="textarea"
              maxLength={240}
              required
              rows={3}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="How clinics in Hyderabad cut appointment no-shows by 40%."
            />
            <p className="mt-1 text-right text-xs text-muted">{form.body.length}/240</p>
          </div>
          <div className="mb-4">
            <label className="label" htmlFor="push-path">Opens (optional)</label>
            <input
              id="push-path"
              className="input"
              maxLength={255}
              value={form.path}
              onChange={(e) => setForm({ ...form, path: e.target.value })}
              placeholder="/blog/my-post, /services/ai-agents, /courses"
            />
            <p className="mt-1 text-xs text-muted">
              A page on the website. Blog posts, services and Contact open inside the mobile app.
            </p>
          </div>
          <div className="mb-4">
            <label className="label" htmlFor="push-audience">Send to</label>
            <select
              id="push-audience"
              className="input"
              value={form.audience}
              onChange={(e) => setForm({ ...form, audience: e.target.value })}
            >
              {AUDIENCES.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
          {sendError ? (
            <p className="mb-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">
              {sendError}
            </p>
          ) : null}
          {sendResult ? (
            <p className="mb-4 rounded-lg bg-green-50 px-3.5 py-2.5 text-sm font-medium text-green-700">
              {sendResult}
            </p>
          ) : null}
          <button type="submit" disabled={sending} className="btn-primary w-full disabled:opacity-60">
            {sending ? "Sending…" : "Send notification"}
          </button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Notification</th>
                <th>Audience</th>
                <th>Delivered</th>
                <th>Sent</th>
              </tr>
            </thead>
            <tbody>
              {initialHistory.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-muted">
                    No notifications sent yet.
                  </td>
                </tr>
              ) : (
                initialHistory.map((n) => (
                  <tr key={n.id}>
                    <td className="max-w-96">
                      <p className="truncate font-medium text-ink">{n.title}</p>
                      <p className="truncate text-xs text-muted">{n.body}</p>
                      {n.link_path ? <p className="truncate text-xs text-deep">{n.link_path}</p> : null}
                    </td>
                    <td className="text-muted">
                      {AUDIENCES.find((a) => a.value === n.audience)?.label ?? n.audience}
                    </td>
                    <td>
                      {n.status === "failed" ? (
                        <span className="text-red-600" title={n.error_message ?? undefined}>
                          Failed
                        </span>
                      ) : n.audience === "desktop" ? (
                        <span className="text-muted">Desktop feed</span>
                      ) : (
                        <span title={n.error_message ?? undefined}>
                          {n.sent_count}
                          {n.failed_count ? (
                            <span className="text-red-600"> · {n.failed_count} failed</span>
                          ) : null}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-muted">{formatWhen(n.sent_at ?? n.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <form onSubmit={saveConfig} className="card p-5">
        <h2 className="text-base font-semibold text-ink">App versions and store links</h2>
        <p className="mb-5 mt-1 text-sm text-muted">
          Apps older than the <strong>minimum version</strong> show an &ldquo;Update required&rdquo; screen.
          Apps older than the <strong>latest version</strong> show a dismissible &ldquo;Update available&rdquo;
          message. Raise these only after the new version is live in the store. Tick{" "}
          <strong>Available for download</strong> once the app is published (or, for desktop, once
          the installer files for the latest version are uploaded) so the{" "}
          <Link href="/download" className="text-deep underline">download page</Link> links to it.
        </p>
        <div className="grid gap-5 md:grid-cols-3">
          {PLATFORMS.map((p) => (
            <fieldset key={p.key} className="space-y-3" disabled={!canEditConfig}>
              <legend className="mb-2 text-sm font-semibold text-ink">{p.label}</legend>
              <div>
                <label className="label" htmlFor={`${p.key}-min`}>Minimum version</label>
                <input
                  id={`${p.key}-min`}
                  className="input"
                  value={config[`${p.key}_min_version`] ?? ""}
                  onChange={setField(`${p.key}_min_version`)}
                />
              </div>
              <div>
                <label className="label" htmlFor={`${p.key}-latest`}>Latest version</label>
                <input
                  id={`${p.key}-latest`}
                  className="input"
                  value={config[`${p.key}_latest_version`] ?? ""}
                  onChange={setField(`${p.key}_latest_version`)}
                />
              </div>
              <div>
                <label className="label" htmlFor={`${p.key}-url`}>{p.hint}</label>
                <input
                  id={`${p.key}-url`}
                  className="input"
                  type="url"
                  value={config[`${p.key}_update_url`] ?? ""}
                  onChange={setField(`${p.key}_update_url`)}
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={config[`${p.key}_available`] === "1"}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, [`${p.key}_available`]: e.target.checked ? "1" : "0" }))
                  }
                />
                Available for download
              </label>
            </fieldset>
          ))}
        </div>
        {configMessage ? (
          <p
            className={`mt-5 rounded-lg px-3.5 py-2.5 text-sm font-medium ${
              configMessage.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
            }`}
          >
            {configMessage.text}
          </p>
        ) : null}
        {canEditConfig ? (
          <button type="submit" disabled={saving} className="btn-primary mt-5 disabled:opacity-60">
            {saving ? "Saving…" : "Save versions"}
          </button>
        ) : (
          <p className="mt-5 text-sm text-muted">Only admins can change these settings.</p>
        )}
      </form>
    </div>
  );
}
