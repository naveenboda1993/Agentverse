import type { Metadata } from "next";
import { getPublishedFaqs } from "@/lib/content";
import { buildMetadata } from "@/lib/seo";
import { JsonLd, breadcrumbSchema, faqPageSchema } from "@/lib/schema";
import { FaqAccordion } from "@/components/FaqAccordion";
import { CtaSection } from "@/components/home/FaqSection";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Frequently Asked Questions",
  description:
    "Answers to common questions about AI Agents, AI Assistants, business automation, custom software, and working with AgentVerse Technologies.",
  path: "/faq",
});

export default async function FaqPage() {
  const faqs = await getPublishedFaqs();

  const grouped = faqs.reduce<Record<string, typeof faqs>>((acc, f) => {
    const key = f.category || "General";
    (acc[key] ||= []).push(f);
    return acc;
  }, {});

  return (
    <>
      <JsonLd data={faqPageSchema(faqs.map((f) => ({ question: f.question, answer: f.answer })))} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "FAQ", href: "/faq" },
        ])}
      />
      <section className="bg-mist pb-12 pt-32">
        <div className="container-x">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
            FAQ
          </p>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Direct answers to the questions business leaders ask most. If you do not find your
            answer, talk to us.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-x max-w-4xl">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category} className="mb-10 last:mb-0">
              <h2 className="mb-5 text-xl font-bold text-ink">{category}</h2>
              <FaqAccordion
                items={items.map((f) => ({ question: f.question, answer: f.answer }))}
              />
            </div>
          ))}
        </div>
      </section>

      <CtaSection />
    </>
  );
}
