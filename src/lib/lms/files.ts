import { detectFileType } from "@/lib/uploads";

const OFFICE_ZIP = new Set(["docx", "pptx", "xlsx", "zip"]);

/**
 * Detects an uploaded file's real type from its bytes. ZIP-based formats
 * (docx/pptx/xlsx/zip) share a signature, so the original extension picks
 * between them. Returns the extension to store, or null if not allowed.
 */
export function detectLmsUpload(buffer: Buffer, originalName: string, allowed: string[]): string | null {
  const detected = detectFileType(buffer);
  if (!detected) return null;
  let ext = detected.ext;
  if (ext === "docx") {
    const fromName = originalName.split(".").pop()?.toLowerCase() || "";
    ext = OFFICE_ZIP.has(fromName) ? fromName : "zip";
  }
  return allowed.includes(ext) ? ext : null;
}

export { formatBytes } from "./format";
