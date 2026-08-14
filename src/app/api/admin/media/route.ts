import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { query, insert, execute } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import { detectFileType } from "@/lib/uploads";

const MAX_SIZE = 8 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(["jpg", "png", "webp", "gif", "pdf"]);

export async function GET(request: Request) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  let sql = `SELECT * FROM media`;
  if (q) {
    sql += ` WHERE filename LIKE ? OR alt_text LIKE ? ORDER BY id DESC LIMIT 200`;
    return NextResponse.json({
      media: await query(sql, [`%${q}%`, `%${q}%`]),
    });
  }
  const media = await query("SELECT * FROM media ORDER BY id DESC LIMIT 200");
  return NextResponse.json({ media });
}

export async function POST(request: Request) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "File must be under 8 MB" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectFileType(buffer);
  if (!detected || !ALLOWED_EXTENSIONS.has(detected.ext)) {
    return NextResponse.json(
      { error: "Unsupported file type. Use JPG, PNG, WebP, GIF, or PDF." },
      { status: 400 }
    );
  }

  const uniqueName = `${randomUUID()}.${detected.ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads", "media");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, uniqueName), buffer);

  const url = `/uploads/media/${uniqueName}`;
  const alt = form.get("alt_text")?.toString() || file.name;

  try {
    const id = await insert(
      `INSERT INTO media (filename, path, url, mime_type, size_bytes, alt_text, title, caption, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        file.name,
        url,
        url,
        detected.mime,
        file.size,
        alt,
        form.get("title")?.toString() || null,
        form.get("caption")?.toString() || null,
        auth.userId,
      ]
    );
    await logAudit(
      auth.userId,
      "media.upload",
      "media",
      id,
      null,
      { filename: file.name },
      request
    );
    return NextResponse.json({ success: true, id, url });
  } catch {
    await unlink(path.join(uploadDir, uniqueName)).catch(() => {});
    return NextResponse.json({ error: "Could not save file" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const body = await request.json().catch(() => ({}));
  const altText = typeof body.alt_text === "string" ? body.alt_text.slice(0, 500) : null;
  const title = typeof body.title === "string" ? body.title.slice(0, 190) : null;
  const caption = typeof body.caption === "string" ? body.caption.slice(0, 500) : null;
  try {
    await execute("UPDATE media SET alt_text = ?, title = ?, caption = ? WHERE id = ?", [
      altText,
      title,
      caption,
      id,
    ]);
    await logAudit(auth.userId, "media.update", "media", id, null, { id }, request);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not update media" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const media = await query<{ path: string }>("SELECT path FROM media WHERE id = ?", [id]);
  if (media.length) {
    const filePath = path.join(process.cwd(), "public", media[0].path.replace(/^\//, ""));
    await unlink(filePath).catch(() => {});
  }
  await execute("DELETE FROM media WHERE id = ?", [id]);
  await logAudit(auth.userId, "media.delete", "media", id, null, null, request);
  return NextResponse.json({ success: true });
}
