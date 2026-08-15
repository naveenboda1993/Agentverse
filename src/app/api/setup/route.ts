import { NextResponse } from "next/server";
import { getSetupStatus, isSystemSeeded, runMigrate, runSchema, runSeed, runFileByName, runQuery } from "@/lib/setup";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import type { AdminContext } from "@/lib/admin";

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

async function authorize(
  request: Request
): Promise<AdminContext | null | NextResponse> {
  if (!(await isSystemSeeded())) {
    const secret = process.env.SETUP_SECRET;
    if (secret && request.headers.get("x-setup-secret") !== secret) {
      return NextResponse.json({ error: "Invalid setup secret" }, { status: 403 });
    }
    return null;
  }
  return requireApiAdmin(ROLES.admin);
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

  const safeName = (name: string) => name.replace(/\.\.\//g, "").split("/").pop() || "";

  try {
    if (action === "status") {
      return NextResponse.json({ status: await getSetupStatus() });
    }
    if (action === "migrate") {
      const messages = await runMigrate();
      return NextResponse.json({ ok: true, messages });
    }
    if (action === "schema") {
      const message = await runSchema();
      return NextResponse.json({ ok: true, messages: [message] });
    }
    if (action === "seed") {
      const message = await runSeed();
      return NextResponse.json({ ok: true, messages: [message] });
    }
    if (action.startsWith("file:")) {
      const name = safeName(action.slice("file:".length));
      if (!name.endsWith(".sql")) {
        return NextResponse.json({ error: "Only .sql files can be run" }, { status: 400 });
      }
      const message = await runFileByName(name);
      return NextResponse.json({ ok: true, messages: [message] });
    }
    const sql = action.slice("query:".length).trim();
    if (!sql) return NextResponse.json({ error: "Empty query" }, { status: 400 });
    const result = await runQuery(sql);
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await logAudit(auth?.userId ?? 0, "setup.error", "setup", null, null, message, request);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
