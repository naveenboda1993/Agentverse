import { NextResponse } from "next/server";
import { logAudit, requireApiAdmin, requireSameOrigin, ROLES } from "@/lib/admin";
import { getConfigValues, saveConfigValues } from "@/lib/api/apps";
import { appConfigSchema } from "@/lib/api/apps-admin-schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAdmin(ROLES.admin);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json({ config: await getConfigValues() });
}

/** PUT — minimum / latest versions and store links for the apps. */
export async function PUT(request: Request) {
  const origin = requireSameOrigin(request);
  if (origin) return origin;
  const auth = await requireApiAdmin(ROLES.admin);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const parsed = appConfigSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0] ? `${String(issue.path[0]).replace(/_/g, " ")}: ` : "";
    return NextResponse.json({ error: `${field}${issue?.message || "Validation failed"}` }, { status: 400 });
  }

  try {
    const before = await getConfigValues();
    await saveConfigValues(parsed.data);
    await logAudit(auth.userId, "app_config.update", "app_config", null, before, parsed.data, request);
    return NextResponse.json({ success: true, config: await getConfigValues() });
  } catch (err) {
    const missing = (err as { code?: string }).code === "ER_NO_SUCH_TABLE";
    return NextResponse.json(
      {
        error: missing
          ? "Run database/mobile_push_releases.sql from Database Setup first."
          : "Could not save the app settings.",
      },
      { status: 500 }
    );
  }
}
