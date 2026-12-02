import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAdmin, requireSameOrigin, logAudit, ROLES } from "@/lib/admin";
import { assignJob, cancelJob } from "@/lib/video/jobs";
import { PROVIDER_IDS } from "@/lib/video/providers";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/;

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("assign"), provider: z.enum(PROVIDER_IDS) }),
  z.object({ action: z.literal("cancel"), reason: z.string().max(250).optional() }),
]);

/**
 * POST /api/admin/video-jobs/<id>
 *   { action: "assign", provider: "huggingface" | "kaggle" }  — pending/failed -> queued
 *   { action: "cancel", reason? }                             — pending/queued -> failed
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrf = requireSameOrigin(request);
  if (csrf) return csrf;
  const auth = await requireApiAdmin(ROLES.admin);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
  }
  const b = parsed.data;

  if (b.action === "assign") {
    const ok = await assignJob(id, b.provider, auth.userId);
    if (!ok) return NextResponse.json({ error: "Only waiting or failed jobs can be assigned" }, { status: 409 });
    await logAudit(auth.userId, "video_job.assign", "video_job", null, null, { id, provider: b.provider }, request);
    return NextResponse.json({ success: true });
  }

  const ok = await cancelJob(id, b.reason);
  if (!ok) return NextResponse.json({ error: "Only waiting or queued jobs can be cancelled" }, { status: 409 });
  await logAudit(auth.userId, "video_job.cancel", "video_job", null, null, { id }, request);
  return NextResponse.json({ success: true });
}
