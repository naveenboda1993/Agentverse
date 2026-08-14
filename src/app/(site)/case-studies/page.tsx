import type { Metadata } from "next";
import { getPublishedCaseStudies } from "@/lib/content";
import { buildMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/utils";
import { Markdown } from "@/components/Markdown";
import { CtaSection } from "@/components/home/FaqSection";
import { Button } from "@/components/ui";
import { JsonLd, breadcrumbSchema } from "@/lib/schema";
import type { CaseStudy } from "@/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Case Studies",
  description:
    "How AgentVerse Technologies applies AI and software engineering to real business problems. Only measured, verified outcomes are published.",
  path: "/case-studies",
});

type CaseStudySection = Pick<
  CaseStudy,
  | "summary"
  | "challenge"
  | "solution"
  | "technology"
  | "architecture"
  | "implementation"
  | "results"
  | "lessons"
>;

const sections: { key: keyof CaseStudySection; title: string }[] = [
  { key: "summary", title: "Overview" },
  { key: "challenge", title: "The Challenge" },
  { key: "solution", title: "The Solution" },
  { key: "technology", title: "Technology" },
  { key: "architecture", title: "Architecture" },
  { key: "implementation", title: "Implementation" },
  { key: "results", title: "Results" },
  { key: "lessons", title: "Lessons Learned" },
];

export default async function CaseStudiesPage() {
  const caseStudies = await getPublishedCaseStudies();

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "Case Studies", href: "/case-studies" },
        ])}
      />
      <section className="bg-mist pb-12 pt-32">
        <div className="container-x">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
            Case Studies
          </p>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">
            Real Projects, Measured Results
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            We publish measurable results only when real data exists. Case studies marked as
            placeholders are sample content awaiting verified client data.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-x">
          <div className="space-y-12">
            {caseStudies.map((cs) => (
              <article
                key={cs.id}
                id={cs.slug}
                className="scroll-mt-28 rounded-3xl border border-line bg-white p-8 lg:p-12"
              >
                <div className="mb-6 flex flex-wrap items-center gap-3 text-sm text-muted">
                  <span className="rounded-full bg-mist px-3 py-1 font-semibold text-deep">
                    {cs.industry}
                  </span>
                  {cs.client && <span>Client: {cs.client}</span>}
                  {cs.published_at && <span>{formatDate(cs.published_at)}</span>}
                </div>
                <h2 className="text-2xl font-bold text-ink lg:text-3xl">{cs.title}</h2>
                <p className="mt-3 max-w-3xl text-muted">{cs.summary}</p>

                <div className="mt-8 grid gap-8 lg:grid-cols-2">
                  {sections
                    .filter((s) => s.key !== "summary" && cs[s.key])
                    .map((s) => (
                      <div
                        key={s.key}
                        className={
                          s.key === "challenge" || s.key === "solution" ? "lg:col-span-2" : ""
                        }
                      >
                        <h3 className="mb-2 text-lg font-semibold text-ink">{s.title}</h3>
                        <Markdown>{cs[s.key]}</Markdown>
                      </div>
                    ))}
                </div>

                <div className="mt-8 border-t border-line pt-6">
                  <Button href="/contact">Build a similar solution</Button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaSection />
    </>
  );
}
