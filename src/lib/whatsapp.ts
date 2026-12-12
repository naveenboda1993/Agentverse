/**
 * WhatsApp contact helpers. The number comes from Admin → Settings → "WhatsApp number"
 * (falls back to the contact phone, like the contact page and /api/v1 do).
 */

/** Digits only, with country code (e.g. "919876543210"), or "" when not set. */
export function whatsappNumber(settings: Record<string, string>): string {
  return (settings.whatsapp_number || settings.contact_phone || "").replace(/[^\d]/g, "");
}

export const WHATSAPP_GREETING = "Hi AgentVerse, I'd like to know more about your services.";

/** wa.me link that opens a chat with the number, with an optional pre-filled message. */
export function whatsappLink(number: string, text: string = WHATSAPP_GREETING): string {
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
