import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedServices } from "@/lib/content";
import { buildMetadata } from "@/lib/seo";
import { CtaSection } from "@/components/home/FaqSection";
import { SectionHeading } from "@/components/ui";
import { Reveal } from "@/components/animations";
import { JsonLd, breadcrumbSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "AI, Automation & Software Services in Hyderabad",
  description:
    "AI agents, chatbots, generative AI, business automation, AI integration and custom software development from AgentVerse in Hyderabad, India. Book a free consultation.",
  path: "/services",
});

const iconMap: Record<string, React.ReactNode> = {
  agent: (
    <path d="M12 2a3.5 3.5 0 011.34 6.73c.4.47.66 1.06.66 1.77v2H7v-2c0-.71.26-1.3.66-1.77A3.5 3.5 0 0112 2zm-5 9.5v2a3 3 0 003 3h4a3 3 0 003-3v-2M7 17h10v2a2 2 0 01-2 2H9a2 2 0 01-2-2v-2z" />
  ),
  assistant: (
    <path d="M4 5h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V7a2 2 0 012-2zm3 6h.01M8.5 13.5h.01M12 11h.01M13.5 13.5h.01M17 11h.01M18.5 13.5h.01M4 18l-1 3h2l-1-3z" />
  ),
  spark: <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />,
  workflow: <path d="M4 7h16M4 12h16M4 17h10M14 20l5-5-2-2-5 5z" />,
  code: <path d="M8 6l-5 6 5 6M16 6l5 6-5 6M13 4l-3 16" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18" />
    </>
  ),
  phone: (
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z" />
  ),
  plug: <path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 01-12 0V8zm4 9v4m4-4v4" />,
};

export default async function ServicesPage() {
  const services = await getPublishedServices();

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "Solutions", href: "/services" },
        ])}
      />
      <section className="bg-mist pb-14 pt-32">
        <div className="container-x">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
            Solutions
          </p>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">
            AI Solutions &amp; Software Services
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            We help businesses move from chatbots that answer to AI systems that act — and from
            ideas to production software.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-x">
          <SectionHeading
            align="left"
            eyebrow="What we do"
            title="Services designed to build and ship"
            description="Every service is delivered with the same discipline: clear goals, secure architecture, and measured results."
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service, i) => (
              <Reveal key={service.id} delay={(i % 3) * 90}>
                <Link
                  href={`/services/${service.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-line bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-azure hover:shadow-lg hover:shadow-azure/10"
                >
                  <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-mist text-deep transition-colors group-hover:bg-deep group-hover:text-white">
                    <svg
                      className="h-6 w-6"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {iconMap[service.icon] ?? iconMap.spark}
                    </svg>
                  </span>
                  <h2 className="text-lg font-semibold text-ink">{service.title}</h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                    {service.short_description}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-deep">
                    Explore {service.title}
                    <svg
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M3 10a.75.75 0 01.75-.75h10.6L10.3 5.1a.75.75 0 111.06-1.06l5.5 5.5a.75.75 0 010 1.06l-5.5 5.5a.75.75 0 01-1.06-1.06l4.05-4.05H3.75A.75.75 0 013 10z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaSection />
    </>
  );
}
