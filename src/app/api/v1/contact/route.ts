import { contactRequestSchema, type ContactResponse } from "@agentverse/shared";
import { insert } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { apiError, apiJson, apiPreflight, readJson } from "@/lib/api/http";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/**
 * POST /api/v1/contact — enquiry from the mobile app. Public (no sign-in).
 * Saved to contact_submissions with source "mobile_app", so it shows in
 * Admin → Leads next to website enquiries.
 */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!rateLimit(`api-contact:${ip}`, 5, 10 * 60_000)) {
    return apiError(request, 429, "rate_limited", "Too many messages. Please try again later.");
  }

  const parsed = contactRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? "form");
      if (!fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    // A filled honeypot means a bot: pretend success so it doesn't retry.
    if (fieldErrors.website) return apiJson<ContactResponse>(request, { success: true });
    return apiError(request, 400, "validation_failed", "Please check the highlighted fields.", fieldErrors);
  }

  const d = parsed.data;
  const values = [
    d.name,
    d.email,
    d.phone || null,
    d.company || null,
    d.service || null,
    d.message,
    ip,
    request.headers.get("user-agent")?.slice(0, 255) || null,
  ];

  try {
    try {
      await insert(
        `INSERT INTO contact_submissions
           (name, email, phone, company, service, message, ip_address, user_agent, source)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'mobile_app')`,
        values
      );
    } catch (err) {
      // database/mobile_app_leads.sql not applied yet: save without the source column.
      if ((err as { code?: string }).code !== "ER_BAD_FIELD_ERROR") throw err;
      await insert(
        `INSERT INTO contact_submissions
           (name, email, phone, company, service, message, ip_address, user_agent)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        values
      );
    }
    return apiJson<ContactResponse>(request, { success: true }, 201);
  } catch {
    return apiError(request, 500, "server_error", "Could not send your message. Please try again.");
  }
}
