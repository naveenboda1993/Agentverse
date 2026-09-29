import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import {
  getSeedState,
  getSetupStatus,
  isSetupQueryEnabled,
  runMigrate,
  runSchema,
  runSeed,
  runFileByName,
  runQuery,
} from "@/lib/setup";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import type { AdminContext } from "@/lib/admin";
import { clearContentCache } from "@/lib/content-cache";

type SetupAction = "status" | "migrate" | "schema" | "seed" | `file:${string}` | `query:${string}`;

function isSetupAction(value: unknown): value is SetupAction {
  if (typeof value !== "string") return false;
  return (
    value === "status" ||
    value === "migrate" ||
    value === "schema" ||
    value === "seed" ||
    value.startsWith("file:") ||
    value.startsWith("query:")
  );
}

function secretMatches(request: Request): boolean {
  const expected = process.env.SETUP_SECRET;
  const given = request.headers.get("x-setup-secret");
  if (!expected || !given) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Access rules:
 *  - A logged-in admin can always use setup.
 *  - Before the database is seeded (bootstrap), a request is allowed when it
 *    carries the correct SETUP_SECRET. In development the secret is optional.
 *    In production SETUP_SECRET is mandatory — without it bootstrap is closed.
 *  - If the seed check fails (DB unreachable, bad credentials …) we fail
 *    closed: only the SETUP_SECRET or an admin session is accepted.
 *
 * Returns the admin context, null for secret/bootstrap access, or a 4xx response.
 */
async function authorize(request: Request): Promise<AdminContext | null | NextResponse> {
  const admin = await requireApiAdmin(ROLES.admin);
  if (!(admin instanceof NextResponse)) return admin;

  const state = await getSeedState();
  if (state === "seeded") return admin; // the 401/403 from requireApiAdmin

  if (secretMatches(request)) return null;

  const isProd = process.env.NODE_ENV === "production";
  if (state === "unseeded" && !isProd && !process.env.SETUP_SECRET) return null;

  if (isProd && !process.env.SETUP_SECRET) {
    return NextResponse.json(
      { error: "Setup is locked. Set the SETUP_SECRET environment variable to bootstrap the database." },
      { status: 403 }
    );
  }
  return NextResponse.json({ error: "Invalid or missing setup secret" }, { status: 403 });
}

export async function GET(request: Request) {
  const auth = await authorize(request);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json({ status: await getSetupStatus() });
}

export async function POST(request: Request) {
  const auth = await authorize(request);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const action = (body as { action?: unknown })?.action;
  if (!isSetupAction(action)) {
    return NextResponse.json(
      { error: "Provide an action: migrate | schema | seed | file:<name> | query:<sql>" },
      { status: 400 }
    );
  }

  // Only plain file names inside database/ (no paths).
  const safeName = (name: string) => (/^[A-Za-z0-9._-]+\.sql$/.test(name) ? name : "");

  try {
    if (action === "status") {
      return NextResponse.json({ status: await getSetupStatus() });
    }
    if (action === "migrate") {
      const messages = await runMigrate();
      await logAudit(auth?.userId ?? null, "setup.migrate", "setup", null, null, messages, request);
      return NextResponse.json({ ok: true, messages });
    }
    if (action === "schema") {
      const message = await runSchema();
      await logAudit(auth?.userId ?? null, "setup.schema", "setup", null, null, message, request);
      return NextResponse.json({ ok: true, messages: [message] });
    }
    if (action === "seed") {
      const message = await runSeed();
      await logAudit(auth?.userId ?? null, "setup.seed", "setup", null, null, "seed applied", request);
      return NextResponse.json({ ok: true, messages: [message] });
    }
    if (action.startsWith("file:")) {
      const name = safeName(action.slice("file:".length).trim());
      if (!name) {
        return NextResponse.json({ error: "Only .sql files in database/ can be run" }, { status: 400 });
      }
      const message = await runFileByName(name);
      await logAudit(auth?.userId ?? null, "setup.file", "setup", null, null, name, request);
      return NextResponse.json({ ok: true, messages: [message] });
    }

    // Ad-hoc SQL: disabled in production unless explicitly enabled, and
    // never available through the bootstrap secret alone once seeded.
    if (!isSetupQueryEnabled()) {
      return NextResponse.json(
        { error: "Ad-hoc queries are disabled in production. Set ENABLE_SETUP_QUERY=true to allow them." },
        { status: 403 }
      );
    }
    const sql = action.slice("query:".length).trim();
    if (!sql) return NextResponse.json({ error: "Empty query" }, { status: 400 });
    const result = await runQuery(sql);
    await logAudit(auth?.userId ?? null, "setup.query", "setup", null, null, sql.slice(0, 2000), request);
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await logAudit(auth?.userId ?? null, "setup.error", "setup", null, null, message, request);
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    // Setup writes through its own connection, bypassing db.ts write tracking.
    if (action !== "status") clearContentCache();
  }
}
