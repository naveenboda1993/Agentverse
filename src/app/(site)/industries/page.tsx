import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedIndustries } from "@/lib/content";
import { buildMetadata } from "@/lib/seo";
import { CtaSection } from "@/components/home/FaqSection";
import { Reveal } from "@/components/animations";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "AI Solutions by Industry | Hyderabad & India",
  description:
    "AI agents, chatbots and automation for healthcare, finance, retail, education, manufacturing and startups across India, from Hyderabad. Book a free call.",
  path: "/industries",
});

const icons: Record<string, string> = {
  healthcare:
    "M12 21c-4.4-2.4-7-5.5-7-9a5 5 0 0110-3 5 5 0 0110 3c0 3.5-2.6 6.6-7 9-1.3.7-2.4.9-3 1-.6-.1-1.7-.3-3-1z",
  finance: "M3 20h18M6 20V9m6 11V4m6 16V11",
  retail: "M3 9l3 11h12l3-11M3 9l2-5h14l2 5M3 9h18M9 9l1.5 5M12 9v5M15 9l-1.5 5",
  education: "M12 4L2 9l10 5 10-5-10-5zM6 11.5V16c0 1.5 3 2.5 6 2.5s6-1 6-2.5v-4.5M22 9v5",
  manufacturing: "M4 20h16M6 20V8l6-4 6 4v12M9 20v-4h6v4M10 11h1m3 0h1",
  startups: "M12 3l8 4-8 4-8-4 8-4zM4 11l8 4 8-4M4 16l8 4 8-4",
};

export default async function IndustriesPage() {
  const industries = await getPublishedIndustries();

  return (
    <>
      <section className="bg-mist pb-14 pt-32">
        <div className="container-x">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
            Industries
          </p>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">
            AI That Fits How Your Industry Works
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Every industry has its own workflows, regulations, and pain points. We build AI
            solutions around those realities — not around generic templates.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-x grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {industries.map((industry, i) => (
            <Reveal key={industry.id} delay={(i % 3) * 90}>
              <Link
                href={`/industries/${industry.slug}`}
                className="group flex h-full flex-col rounded-2xl border border-line bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-azure hover:shadow-lg hover:shadow-azure/10"
              >
                <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-deep/10 text-deep transition-colors group-hover:bg-deep group-hover:text-white">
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
                    <path d={icons[industry.slug] ?? icons.startups} />
                  </svg>
                </span>
                <h2 className="text-lg font-semibold text-ink">{industry.title}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                  {industry.short_description}
                </p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-deep">
                  Explore {industry.title}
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
      </section>

      <CtaSection />
    </>
  );
}
