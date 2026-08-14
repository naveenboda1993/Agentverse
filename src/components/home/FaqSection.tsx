import Link from "next/link";
import { getPublishedFaqs } from "@/lib/content";
import { FaqAccordion } from "../FaqAccordion";
import { SectionHeading } from "../ui";

export async function FaqPreview() {
  const faqs = await getPublishedFaqs();
  if (!faqs.length) return null;

  return (
    <section className="section">
      <div className="container-x">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading
              align="left"
              eyebrow="FAQ"
              title="Common Questions, Clear Answers"
              description="Direct answers to the questions business leaders ask us most. Need more? Ask us directly."
            />
            <Link href="/faq" className="btn-outline">
              View all FAQs
            </Link>
          </div>
          <FaqAccordion
            items={faqs.slice(0, 5).map((f) => ({ question: f.question, answer: f.answer }))}
          />
        </div>
      </div>
    </section>
  );
}

export function CtaSection() {
  return (
    <section className="relative overflow-hidden bg-deep text-white">
      <div
        className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-azure/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-dark/50 blur-3xl"
        aria-hidden="true"
      />
      <div className="container-x relative py-20 text-center lg:py-24">
        <h2 className="mx-auto max-w-2xl text-3xl font-bold sm:text-4xl">
          Ready to Turn Your Workflow Into an Intelligent System?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-white/80">
          Tell us about a process you want to automate or a product you want to build. We will
          respond within one business day.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/contact" className="btn bg-white text-deep hover:bg-mist">
            Discuss Your Project
          </Link>
          <Link href="/services" className="btn-ghost-dark">
            Explore AI Solutions
          </Link>
        </div>
      </div>
    </section>
  );
}
