import Link from "next/link";
import { Logo } from "./Logo";
import { siteConfig } from "@/lib/site";
import { getSiteSettings } from "@/lib/content";
import { NewsletterForm } from "@/components/contact/ContactForm";
import { WhatsAppIcon } from "@/components/chat/WhatsAppIcon";
import { whatsappLink, whatsappNumber } from "@/lib/whatsapp";

const columns = [
  {
    heading: "Solutions",
    links: [
      { label: "AI Agents", href: "/services/ai-agents" },
      { label: "AI Assistants", href: "/services/ai-assistants" },
      { label: "Generative AI", href: "/services/generative-ai" },
      { label: "Business Automation", href: "/services/business-automation" },
      { label: "AI Integration", href: "/services/ai-integration" },
      { label: "Software Solutions", href: "/services/software-development" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Contact", href: "/contact" },
      { label: "Industries", href: "/industries" },
      { label: "Case Studies", href: "/case-studies" },
      { label: "FAQ", href: "/faq" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Learning Hub", href: "/learn" },
      { label: "Blog", href: "/blog" },
      { label: "Download the App", href: "/download" },
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
];

export async function Footer() {
  let settings: Record<string, string> = {};
  try {
    settings = await getSiteSettings();
  } catch {
    // Static prerenders must not fail if the DB is temporarily unavailable.
  }
  const about =
    settings.footer_about ||
    "AI that understands. Software that works. Automation that delivers. We build AI Agents, AI Assistants, and custom software that help businesses automate work, improve productivity, and grow faster.";
  const email = settings.contact_email || siteConfig.email;
  const phone = settings.contact_phone || "";
  const whatsapp = whatsappNumber(settings);

  return (
    <footer className="bg-dark text-white">
      <div className="container-x py-14 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo variant="light" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/70">{about}</p>
            <div className="mt-6 space-y-2 text-sm text-white/70">
              <address className="not-italic">
                {siteConfig.name} · {siteConfig.location.city}, {siteConfig.location.region},{" "}
                {siteConfig.location.countryName}
              </address>
              <a
                href={siteConfig.url}
                className="block hover:text-azure"
                target="_blank"
                rel="noopener noreferrer"
              >
                {siteConfig.url.replace("https://", "")}
              </a>
              <a href={`mailto:${email}`} className="block hover:text-azure">
                {email}
              </a>
              {phone && (
                <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="block hover:text-azure">
                  {phone}
                </a>
              )}
              {whatsapp && (
                <a
                  href={whatsappLink(whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-medium text-[#25D366] hover:text-azure"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  Chat with us on WhatsApp
                </a>
              )}
            </div>
            <div className="mt-6 flex gap-3">
              {[
                {
                  label: "LinkedIn",
                  href: siteConfig.social.linkedin,
                  icon: (
                    <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 110-4.12 2.06 2.06 0 010 4.12zM7.12 20.45H3.55V9h3.57v11.45z" />
                  ),
                },
                {
                  label: "X (Twitter)",
                  href: siteConfig.social.twitter,
                  icon: (
                    <path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.59l5.24 6.93 6.07-6.93zm-1.29 19.5h2.04L6.49 3.24H4.3l13.31 17.41z" />
                  ),
                },
                {
                  label: "Facebook",
                  href: siteConfig.social.facebook,
                  icon: (
                    <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.09 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.55-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.49h-2.8V24C19.62 23.09 24 18.1 24 12.07z" />
                  ),
                },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  aria-label={s.label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-white/70 transition-colors hover:border-azure hover:text-azure"
                >
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    {s.icon}
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {columns.map((col) => (
            <nav key={col.heading} className="lg:col-span-2" aria-label={col.heading}>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white/90">
                {col.heading}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/65 transition-colors hover:text-azure"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white/90">
              Newsletter
            </h3>
            <p className="mt-4 text-sm text-white/65">
              {settings.newsletter_blurb || "Get practical AI insights and updates. No spam."}
            </p>
            <div className="mt-4">
              <NewsletterForm />
            </div>
            <Link href="/unsubscribe" className="mt-3 inline-block text-xs text-white/40 hover:text-azure">
              Unsubscribe
            </Link>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6">
          <div className="flex flex-col items-center justify-between gap-3 text-xs text-white/50 sm:flex-row">
            <p>
              © {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
            </p>
            <div className="flex gap-5">
              <Link href="/privacy-policy" className="hover:text-azure">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-azure">
                Terms
              </Link>
              <Link href="/sitemap.xml" className="hover:text-azure">
                Sitemap
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
