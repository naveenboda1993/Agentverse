import { NextResponse } from "next/server";
import { query, execute } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import { settingsSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const settings = await query("SELECT * FROM settings ORDER BY setting_group, setting_key");
  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Contains unknown settings keys" },
      { status: 400 }
    );
  }

  try {
    for (const [key, value] of Object.entries(parsed.data)) {
      await execute(
        "INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?",
        [key, value, value]
      );
    }
    await logAudit(auth.userId, "settings.update", "settings", null, null, parsed.data, request);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not save settings" }, { status: 500 });
  }
}
