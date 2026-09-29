import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { execute } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";

const schema = z.object({
  id: z.number().int().positive(),
  is_active: z.boolean().optional(),
  new_password: z.string().min(8).max(200).optional(),
});

/** Enable/disable a learner or set a new password for them (no email reset yet). */
export async function PUT(request: Request) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
  }
  const { id, is_active, new_password } = parsed.data;

  if (is_active !== undefined) {
    await execute("UPDATE students SET is_active = ? WHERE id = ?", [is_active ? 1 : 0, id]);
    await logAudit(auth.userId, is_active ? "student.enable" : "student.disable", "student", id, null, null, request);
  }
  if (new_password) {
    await execute("UPDATE students SET password_hash = ? WHERE id = ?", [await bcrypt.hash(new_password, 12), id]);
    await logAudit(auth.userId, "student.password_reset", "student", id, null, null, request);
  }
  return NextResponse.json({ success: true });
}
