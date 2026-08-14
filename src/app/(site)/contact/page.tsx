import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { JsonLd, breadcrumbSchema } from "@/lib/schema";
import { ContactForm, ContactInfo } from "@/components/contact/ContactForm";

export const metadata: Metadata = buildMetadata({
  title: "Contact AgentVerse Technologies",
  description:
    "Talk to our AI experts about AI Agents, AI Assistants, business automation, and custom software. We reply within one business day.",
  path: "/contact",
});

export default function ContactPage() {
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
            within one business day.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <ContactInfo />
          </div>
          <div className="lg:col-span-3">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
