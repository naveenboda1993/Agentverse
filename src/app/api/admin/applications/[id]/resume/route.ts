import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import { readUpload, uploadNameFromUrl } from "@/lib/storage";

/** Resumes contain personal data, so they are only downloadable by admins/editors. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const app = await queryOne<{ resume_path: string | null; name: string }>(
    "SELECT resume_path, name FROM career_applications WHERE id = ?",
    [id]
  );
  const fileName = uploadNameFromUrl(app?.resume_path);
  const upload = fileName ? await readUpload("resumes", fileName) : null;
  if (!app || !fileName || !upload) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  await logAudit(auth.userId, "application.resume_download", "career_application", id, null, null, request);

  const ext = fileName.split(".").pop();
  const safePerson = app.name.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "applicant";
  return new Response(new Uint8Array(upload.data), {
    headers: {
      "Content-Type": upload.mime,
      "Content-Length": String(upload.data.length),
      "Content-Disposition": `attachment; filename="resume-${id}-${safePerson}.${ext}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
