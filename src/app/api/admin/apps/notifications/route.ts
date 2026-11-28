import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { logAudit, requireApiAdmin, requireSameOrigin, ROLES } from "@/lib/admin";
import { rateLimit } from "@/lib/rate-limit";
import { createAndSendNotification } from "@/lib/api/apps";
import { sendNotificationSchema } from "@/lib/api/apps-admin-schema";

export const dynamic = "force-dynamic";

/** GET — recent notifications (Admin → Apps history). */
export async function GET() {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  try {
    const notifications = await query(
      `SELECT id, title, body, link_path, audience, status, sent_count, failed_count,
              error_message, created_at, sent_at
         FROM app_notifications ORDER BY id DESC LIMIT 50`
    );
    return NextResponse.json({ notifications });
  } catch (err) {
    // database/mobile_push_releases.sql not applied yet.
    if ((err as { code?: string }).code === "ER_NO_SUCH_TABLE") {
      return NextResponse.json({ notifications: [] });
    }
    throw err;
  }
}

/** POST — send a notification to the mobile and/or desktop apps. */
export async function POST(request: Request) {
  const origin = requireSameOrigin(request);
  if (origin) return origin;
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  // Guards against double-clicks and accidental repeats.
  if (!rateLimit(`admin-push:${auth.userId}`, 5, 10 * 60_000)) {
    return NextResponse.json(
      { error: "You've sent several notifications recently. Please wait a few minutes." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const parsed = sendNotificationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const d = parsed.data;

  try {
    const result = await createAndSendNotification({
      title: d.title,
      body: d.body,
      path: d.path || null,
      audience: d.audience,
      createdBy: auth.userId,
    });
    await logAudit(
      auth.userId,
      "app_notification.send",
      "app_notification",
      result.id,
      null,
      { title: d.title, audience: d.audience, sent: result.sent, failed: result.failed },
      request
    );
    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    const missing = (err as { code?: string }).code === "ER_NO_SUCH_TABLE";
    return NextResponse.json(
      {
        error: missing
          ? "Run database/mobile_push_releases.sql from Database Setup first."
          : "Could not send the notification.",
      },
      { status: 500 }
    );
  }
}
