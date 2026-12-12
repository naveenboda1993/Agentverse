/**
 * Company knowledge for the chatbot, built from the live CMS content
 * (services, industries, courses, FAQs, contact settings), so the assistant's
 * answers always match what the website shows. Admin edits flow through the
 * content cache, which is cleared on every write.
 */
import {
  getPublishedFaqs,
  getPublishedIndustries,
  getPublishedServices,
  getSiteSettings,
} from "@/lib/content";
import { getPublishedCourses } from "@/lib/lms/queries";
import { whatsappLink, whatsappNumber } from "@/lib/whatsapp";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://agentverseai.in").replace(/\/+$/, "");
const MAX_CHARS = 12_000; // keeps every request small and cheap

function clip(text: string | null | undefined, max: number): string {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

// Each section is loaded on its own: one failing query must not empty the whole prompt.
async function section(title: string, load: () => Promise<string[]>): Promise<string> {
  try {
    const lines = await load();
    return lines.length ? `## ${title}\n${lines.join("\n")}` : "";
  } catch {
    return "";
  }
}

/** Markdown summary of the company's current website content, or "" if the database is unreachable. */
export async function buildChatKnowledge(): Promise<string> {
  const parts = await Promise.all([
    section("Contact", async () => {
      const s = await getSiteSettings();
      const wa = whatsappNumber(s);
      return [
        s.contact_email && `- Email: ${s.contact_email}`,
        s.contact_phone && `- Phone: ${s.contact_phone}`,
        wa &&
          `- WhatsApp (our AI assistant answers there too): +${wa}, chat link ${whatsappLink(wa, "")}`,
        `- Contact form: ${SITE}/contact`,
      ].filter((l): l is string => !!l);
    }),
    section("Services", async () =>
      (await getPublishedServices()).map(
        (s) =>
          `- ${s.title}: ${clip(s.short_description || s.meta_description, 220)} (${SITE}/services/${s.slug})`
      )
    ),
    section("Industries we serve", async () =>
      (await getPublishedIndustries()).map(
        (i) =>
          `- ${i.title}: ${clip(i.short_description || i.meta_description, 160)} (${SITE}/industries/${i.slug})`
      )
    ),
    section("AgentVerse Academy courses", async () =>
      (await getPublishedCourses()).map((c) => {
        const meta = [c.level, c.duration_label].filter(Boolean).join(", ");
        return `- ${c.title}${meta ? ` (${meta})` : ""}: ${clip(c.subtitle, 160)} (${SITE}/courses/${c.slug})`;
      })
    ),
    section("Frequently asked questions", async () =>
      (await getPublishedFaqs()).map(
        (f) => `- Q: ${clip(f.question, 200)}\n  A: ${clip(f.answer, 400)}`
      )
    ),
  ]);
  const text = parts.filter(Boolean).join("\n\n");
  return text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) : text;
}
