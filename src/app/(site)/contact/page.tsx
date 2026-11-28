import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { JsonLd, breadcrumbSchema } from "@/lib/schema";
import { ContactForm, ContactInfo } from "@/components/contact/ContactForm";
import { getSiteSettings } from "@/lib/content";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Contact Us — AI Agency in Hyderabad",
  description:
    "Contact AgentVerse in Hyderabad about AI agents, chatbots, business automation and custom software. We reply within one business day. Book a free consultation.",
  path: "/contact",
});

export default async function ContactPage() {
  let settings: Record<string, string> = {};
  try {
    settings = await getSiteSettings();
  } catch {
    // Render without phone numbers if the DB is unavailable.
  }
  const phone = settings.contact_phone || "";
  const whatsapp = (settings.whatsapp_number || phone).replace(/[^\d]/g, "");
  const { city, region, postalCode, countryName } = siteConfig.location;

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "Contact", href: "/contact" },
        ])}
      />
      <section className="bg-mist pb-14 pt-32">
        <div className="container-x">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
            Contact
          </p>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">
            Let&apos;s Talk About Your AI Project
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Share a workflow you want to automate or a product you want to build. We will respond
            within one business day. We are based in Hyderabad, Telangana, India, and work with
            clients across India and worldwide.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-2">
            <ContactInfo />
            <div className="rounded-2xl border border-line bg-white p-6">
              <h2 className="text-lg font-semibold text-ink">Our location</h2>
              <address className="mt-2 text-sm not-italic leading-relaxed text-muted">
                {siteConfig.name}
                <br />
                {city}, {region} {postalCode}
                <br />
                {countryName}
              </address>
              {(phone || whatsapp) && (
                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                  {phone && (
                    <a
                      href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                      className="font-semibold text-deep hover:underline"
                    >
                      Call {phone}
                    </a>
                  )}
                  {whatsapp && (
                    <a
                      href={`https://wa.me/${whatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-deep hover:underline"
                    >
                      WhatsApp us
                    </a>
                  )}
                </div>
              )}
              <iframe
                title={`Map of ${city}, ${region}`}
                src={`https://www.google.com/maps?q=${encodeURIComponent(`${city}, ${region}, ${countryName}`)}&output=embed`}
                className="mt-4 h-56 w-full rounded-xl border border-line"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
          <div className="lg:col-span-3">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
