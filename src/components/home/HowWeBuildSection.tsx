import { Reveal } from "../animations";
import { SectionHeading } from "../ui";

const steps = [
  {
    number: "01",
    title: "Discover",
    description:
      "We map your workflows, find the highest-impact automation opportunities, and define success metrics.",
  },
  {
    number: "02",
    title: "Design",
    description:
      "We design the AI solution and its architecture — agents, tools, data, permissions, and human approval points.",
  },
  {
    number: "03",
    title: "Build & Test",
    description:
      "We build in small, reviewable increments with automated tests, evaluations, and security checks.",
  },
  {
    number: "04",
    title: "Deploy & Improve",
    description:
      "We launch carefully, monitor real performance, and continuously improve based on measured results.",
  },
];

export function HowWeBuildSection() {
  return (
    <section className="section bg-mist">
      <div className="container-x">
        <SectionHeading
          eyebrow="Our Process"
          title="How We Build AI Solutions"
          description="A disciplined, transparent process that moves from a real business problem to production AI software."
        />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <Reveal key={step.number} delay={i * 100}>
              <div className="relative h-full rounded-2xl border border-line bg-white p-7">
                <span className="text-4xl font-bold text-azure/25">{step.number}</span>
                <h3 className="mt-3 text-lg font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
