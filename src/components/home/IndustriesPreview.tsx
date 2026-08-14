import Link from "next/link";
import { getPublishedIndustries } from "@/lib/content";
import { Reveal } from "../animations";
import { SectionHeading } from "../ui";

const icons: Record<string, string> = {
  healthcare:
    "M12 21c-4.4-2.4-7-5.5-7-9a5 5 0 0110-3 5 5 0 0110 3c0 3.5-2.6 6.6-7 9-1.3.7-2.4.9-3 1-.6-.1-1.7-.3-3-1z",
  finance: "M3 20h18M6 20V9m6 11V4m6 16V11",
  retail: "M3 9l3 11h12l3-11M3 9l2-5h14l2 5M3 9h18M9 9l1.5 5M12 9v5M15 9l-1.5 5",
  education: "M12 4L2 9l10 5 10-5-10-5zM6 11.5V16c0 1.5 3 2.5 6 2.5s6-1 6-2.5v-4.5M22 9v5",
  manufacturing: "M4 20h16M6 20V8l6-4 6 4v12M9 20v-4h6v4M10 11h1m3 0h1",
  startups: "M12 3l8 4-8 4-8-4 8-4zM4 11l8 4 8-4M4 16l8 4 8-4",
};

export async function IndustriesPreview() {
  const industries = await getPublishedIndustries();

  return (
    <section className="section">
      <div className="container-x">
        <SectionHeading
          eyebrow="Industries"
          title="AI Solutions Built for Your Industry"
          description="We adapt AI agents, assistants, and automation to the workflows and compliance needs of each sector."
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {industries.map((industry, i) => (
            <Reveal key={industry.id} delay={(i % 3) * 90}>
              <Link
                href={`/industries/${industry.slug}`}
                className="group flex h-full items-start gap-4 rounded-2xl border border-line bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-azure hover:shadow-lg hover:shadow-azure/10"
              >
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-deep/10 text-deep transition-colors group-hover:bg-deep group-hover:text-white">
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
                <div>
                  <h3 className="text-lg font-semibold text-ink">{industry.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {industry.short_description}
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
