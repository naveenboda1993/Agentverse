"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import type { SetupStatus } from "@/lib/setup";

type Output = {
  ok: boolean;
  messages?: string[];
  result?: { type: "rows"; rows: unknown[]; fields: string[] } | { type: "result"; affectedRows: number; insertId: number };
  error?: string;
};

const buttonBase =
  "inline-flex items-center justify-center rounded-lg bg-deep px-4 py-2 text-sm font-medium text-white transition hover:bg-deep/90 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

export function SetupPanel({ status, isAdmin }: { status: SetupStatus; isAdmin: boolean }) {
  const [current, setCurrent] = useState<SetupStatus>(status);
  const [busy, setBusy] = useState<string | null>(null);
  const [secret, setSecret] = useState("");
  const [query, setQuery] = useState("");
  const [output, setOutput] = useState<Output | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/setup", {
        headers: secret ? { "x-setup-secret": secret } : undefined,
      });
      if (res.ok) {
        const data = (await res.json()) as { status: SetupStatus };
        setCurrent(data.status);
      }
    } catch {
      // keep current status on failure
    }
  }, [secret]);

  const run = useCallback(
    async (action: string) => {
      setBusy(action);
      setError(null);
      setOutput(null);
      try {
        const res = await fetch("/api/setup", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(secret ? { "x-setup-secret": secret } : {}),
          },
          body: JSON.stringify({ action }),
        });
        const data = (await res.json()) as Output & { status?: SetupStatus };
        if (!res.ok) {
          setError(data.error || `Request failed (${res.status})`);
        } else {
          setOutput(data);
          if (data.status) setCurrent(data.status);
          await refresh();
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setBusy(null);
      }
    },
    [secret, refresh]
  );

  const runQuery = useCallback(() => {
    if (!query.trim()) return;
    void run(`query:${query}`);
  }, [query, run]);

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-14">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Database setup</h1>
        <p className="mt-2 text-slate-600">
          Applies the schema and seed data from <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm">database/</code>,
          and runs pending SQL files.
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      {/* Connection status */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Connection</h2>
        {current.connected ? (
          <ul className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
            <li>
              <span className="font-medium">Status:</span>{" "}
              <span className="font-medium text-emerald-600">connected</span>
            </li>
            <li>
              <span className="font-medium">Host:</span> {current.host}:{current.port}
            </li>
            <li>
              <span className="font-medium">Database:</span> {current.database}
            </li>
            <li>
              <span className="font-medium">Version:</span> {current.version}
            </li>
            <li>
              <span className="font-medium">Seeded:</span>{" "}
              {current.systemSeeded ? (
                <span className="font-medium text-emerald-600">yes</span>
              ) : (
                <span className="font-medium text-amber-600">no</span>
              )}
            </li>
          </ul>
        ) : (
          <p className="text-sm text-red-600">
            Could not connect: {current.error || "unknown error"}. Check the DB_* environment variables.
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {!isAdmin && (
            <input
              type="password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="Setup secret (SETUP_SECRET)"
              className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          )}
          <button className={secondaryButton} onClick={() => void refresh()} disabled={!!busy}>
            Refresh
          </button>
        </div>
      </section>

      {/* SQL files */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Schema & seed</h2>
        <ul className="mb-5 divide-y divide-slate-100">
          {current.files.map((file) => (
            <li key={file.name} className="flex items-center justify-between py-2 text-sm">
              <code className="text-slate-700">{file.name}</code>
              <span className={file.applied ? "font-medium text-emerald-600" : "font-medium text-amber-600"}>
                {file.applied ? "applied" : "pending"}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3">
          <button className={buttonBase} onClick={() => void run("migrate")} disabled={!!busy}>
            {busy === "migrate" ? "Running…" : "Run all pending"}
          </button>
          <button className={secondaryButton} onClick={() => void run("schema")} disabled={!!busy}>
            {busy === "schema" ? "Running…" : "Run schema"}
          </button>
          <button className={secondaryButton} onClick={() => void run("seed")} disabled={!!busy}>
            {busy === "seed" ? "Running…" : "Run seed"}
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          New SQL files dropped into <code className="rounded bg-slate-100 px-1 py-0.5">database/</code> are picked up by{" "}
          <em>Run all pending</em>. Schema/seed are idempotent — safe to re-run.
        </p>
      </section>

      {/* Ad-hoc query (disabled in production unless ENABLE_SETUP_QUERY=true) */}
      {current.queryEnabled && (
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Run a query</h2>
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={"SELECT * FROM users;\nSELECT COUNT(*) AS total FROM posts;"}
          rows={4}
          className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
        />
        <button className={`${buttonBase} mt-3`} onClick={runQuery} disabled={!!busy || !query.trim()}>
          {busy === `query:${query}` ? "Running…" : "Run query"}
        </button>
      </section>
      )}

      {/* Output */}
      {output && (
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold">Output</h2>
          {output.messages?.map((m, i) => (
            <p key={i} className="py-0.5 font-mono text-sm text-slate-700">
              ✓ {m}
            </p>
          ))}
          {output.result?.type === "rows" && (
            <pre className="max-h-80 overflow-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
              {JSON.stringify(output.result.rows, null, 2)}
            </pre>
          )}
          {output.result?.type === "result" && (
            <pre className="rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
              {JSON.stringify(
                { affectedRows: output.result.affectedRows, insertId: output.result.insertId },
                null,
                2
              )}
            </pre>
          )}
        </section>
      )}

      {current.systemSeeded && isAdmin && (
        <p className="text-sm text-slate-500">
          Database is seeded. The setup page is accessible to admins only from now on.
        </p>
      )}
      {current.systemSeeded && !isAdmin && (
        <p className="text-sm text-slate-500">
          <Link href="/admin/login" className="font-medium text-deep underline">
            Log in as an admin
          </Link>{" "}
          to run setup actions.
        </p>
      )}
    </main>
  );
}
