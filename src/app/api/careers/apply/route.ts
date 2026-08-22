import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { careerApplicationSchema } from "@/lib/validation";
import { insert, queryOne } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { detectFileType } from "@/lib/uploads";
import { requireSameOrigin } from "@/lib/admin";

const MAX_RESUME_SIZE = 5 * 1024 * 1024;
const ALLOWED_RESUME_EXTENSIONS = new Set(["pdf", "docx"]);

export async function POST(request: Request) {
  const csrf = requireSameOrigin(request);
  if (csrf) return csrf;

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

  if (!rateLimit(`careers:${ip}`, 10, 60000)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const resume = form.get("resume");
  if (!(resume instanceof File)) {
    return NextResponse.json({ error: "Resume file is required" }, { status: 400 });
  }
  if (resume.size > MAX_RESUME_SIZE) {
    return NextResponse.json({ error: "Resume must be under 5 MB" }, { status: 400 });
  }

  const buffer = Buffer.from(await resume.arrayBuffer());
  const detected = detectFileType(buffer);
  if (!detected || !ALLOWED_RESUME_EXTENSIONS.has(detected.ext)) {
    return NextResponse.json({ error: "Resume must be a PDF or DOCX file" }, { status: 400 });
  }

  const parsed = careerApplicationSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please check the form fields" },
      { status: 400 }
    );
  }

  const data = parsed.data;

  const job = await queryOne<{ id: number; application_deadline: Date | null; is_active: number }>(
    `SELECT id, application_deadline, is_active FROM career_jobs WHERE id = ?`,
    [data.job_id]
  );
  if (!job || !job.is_active) {
    return NextResponse.json({ error: "This position is no longer accepting applications" }, { status: 404 });
  }
  if (
    job.application_deadline &&
    new Date(job.application_deadline).getTime() < Date.now()
  ) {
    return NextResponse.json({ error: "This position has closed" }, { status: 400 });
  }

  const uniqueName = `${randomUUID()}.${detected.ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads", "resumes");
  let resumePath = "";

  try {
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, uniqueName), buffer);

    resumePath = `/uploads/resumes/${uniqueName}`;

    await insert(
      `INSERT INTO career_applications
       (job_id, name, email, phone, portfolio_url, cover_letter, resume_path)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.job_id,
        data.name,
        data.email.toLowerCase(),
        data.phone || null,
        data.portfolio_url || null,
        data.cover_letter || null,
        resumePath,
      ]
    );

    return NextResponse.json({ success: true });
  } catch {
    if (resumePath) await unlink(path.join(uploadDir, uniqueName)).catch(() => {});
    return NextResponse.json(
      { error: "Could not submit your application. Please try again." },
      { status: 500 }
    );
  }
}
