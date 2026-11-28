import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { JsonLd, breadcrumbSchema } from "@/lib/schema";
import { SectionHeading, Button } from "@/components/ui";
import { Reveal } from "@/components/animations";
import { CtaSection } from "@/components/home/FaqSection";

export const metadata: Metadata = buildMetadata({
  title: "About Us — AI & Software Company in Hyderabad",
  description:
    "AgentVerse Technologies is an AI-first software company in Hyderabad building AI agents, chatbots, business automation and custom software. Talk to us today.",
  path: "/about",
});

const values = [
  {
    title: "AI-first, product-real",
    description:
      "We lead with AI but we are product engineers first. Every AI feature must fit into software that works reliably.",
  },
  {
    title: "Honest about results",
    description:
      "We publish measured outcomes only. No inflated claims, no guaranteed ROI without evidence.",
  },
  {
    title: "Security by default",
    description:
      "Secrets stay on the server, data stays protected, and every automated action is auditable.",
  },
  {
    title: "Built to maintain",
    description:
      "Clean architecture, tests, and documentation — so your systems stay easy to evolve.",
  },
];

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "About", href: "/about" },
        ])}
      />
      <section className="bg-mist pb-14 pt-32">
        <div className="container-x">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
            About us
          </p>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">
            We build the next generation of intelligent software
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            AgentVerse Technologies is an AI and software solutions company. We help businesses
            automate work, improve productivity, and grow faster with AI Agents, AI Assistants, and
            custom software. We are based in Hyderabad, Telangana, and serve clients across India
            and worldwide.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-x">
          <SectionHeading
            align="left"
            eyebrow="Who we are"
            title="Not an IT outsourcing company. An AI engineering partner."
            description="We are a team of software engineers, AI specialists, and product thinkers. We care about three things: whether the AI actually works in production, whether it fits your business, and whether your team can live with it for the next five years."
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v, i) => (
              <Reveal key={v.title} delay={i * 90}>
                <div className="h-full rounded-2xl border border-line bg-white p-7">
                  <h2 className="text-lg font-semibold text-ink">{v.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{v.description}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-mist">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading
              align="left"
              eyebrow="How we help"
              title="From one workflow to a full product"
              description=""
            />
            <div className="space-y-4">
              {[
                "Automate a single high-volume process with an AI Agent or assistant",
                "Connect AI to your CRM, database, documents, and existing tools",
                "Build web, mobile, or SaaS products with AI built in from the start",
                "Add evaluation, guardrails, and observability so AI stays safe in production",
              ].map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-deep text-white">
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                  <p className="text-muted">{item}</p>
                </div>
              ))}
            </div>
            <div className="mt-8">
              <Button href="/contact">Talk to Our AI Experts</Button>
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-white p-8">
            <p className="font-display text-2xl font-semibold leading-snug text-ink">
              &ldquo;AI that understands. Software that works. Automation that delivers.&rdquo;
            </p>
            <p className="mt-4 text-sm text-muted">
              That is the standard we hold every project to. Explore our{" "}
              <Link href="/services" className="font-semibold text-deep hover:underline">
                solutions
              </Link>
              , read our{" "}
              <Link href="/blog" className="font-semibold text-deep hover:underline">
                blog
              </Link>
              , or{" "}
              <Link href="/contact" className="font-semibold text-deep hover:underline">
                talk to us
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <CtaSection />
    </>
  );
}
