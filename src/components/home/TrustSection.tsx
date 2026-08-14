import Link from "next/link";
import { Reveal } from "../animations";
import { SectionHeading } from "../ui";

const cards = [
  {
    title: "AI Agents",
    description:
      "AI systems that can understand goals, use tools, and complete multi-step workflows.",
    href: "/services/ai-agents",
    icon: (
      <path d="M12 2a3.5 3.5 0 011.34 6.73c.4.47.66 1.06.66 1.77v2H7v-2c0-.71.26-1.3.66-1.77A3.5 3.5 0 0112 2zm-5 9.5v2a3 3 0 003 3h4a3 3 0 003-3v-2M7 17h10v2a2 2 0 01-2 2H9a2 2 0 01-2-2v-2z" />
    ),
  },
  {
    title: "AI Assistants",
    description: "Intelligent assistants for employees, customers, and internal teams.",
    href: "/services/ai-assistants",
    icon: (
      <path d="M4 5h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V7a2 2 0 012-2zm3 6h.01M8.5 13.5h.01M12 11h.01M13.5 13.5h.01M17 11h.01M18.5 13.5h.01M4 18l-1 3h2l-1-3z" />
    ),
  },
  {
    title: "Business Automation",
    description: "Automate repetitive processes and connect existing business systems.",
    href: "/services/business-automation",
    icon: <path d="M4 7h16M4 12h16M4 17h10M14 20l5-5-2-2-5 5z" />,
  },
  {
    title: "Custom Software",
    description:
      "Build scalable web, mobile, and SaaS applications powered by modern technologies.",
    href: "/services/software-development",
    icon: <path d="M8 6l-5 6 5 6M16 6l5 6-5 6M13 4l-3 16" />,
  },
];

export function TrustSection() {
  return (
    <section className="section bg-mist">
      <div className="container-x">
        <SectionHeading
          eyebrow="Why AgentVerse"
          title="AI That Solves Real Business Problems"
          description="We combine AI engineering with practical software delivery — so the technology actually fits how your business works."
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card, i) => (
            <Reveal key={card.title} delay={i * 90}>
              <Link
                href={card.href}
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
                    {card.icon}
                  </svg>
                </span>
                <h3 className="text-lg font-semibold text-ink">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{card.description}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-deep">
                  Learn more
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
  );
}
