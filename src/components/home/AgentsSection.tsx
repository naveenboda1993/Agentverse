import Link from "next/link";
import { Reveal } from "../animations";

const traditional = [
  "Replies to messages",
  "Follows fixed scripts",
  "Cannot access your data",
  "No actions taken",
];

const agent = [
  "Understands intent",
  "Retrieves information",
  "Plans the steps",
  "Uses tools",
  "Executes actions",
  "Verifies results",
];

export function AgentsSection() {
  return (
    <section className="section bg-dark text-white">
      <div className="container-x">
        <Reveal className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-azure">
            AI Agents
          </p>
          <h2 className="text-3xl font-bold sm:text-4xl">
            From AI That Answers to AI That <span className="text-azure">Acts</span>
          </h2>
          <p className="mt-4 text-white/70">
            A traditional chatbot responds. An AI Agent plans, uses tools, and completes work inside
            your business systems.
          </p>
        </Reveal>

        <div className="grid gap-6 lg:grid-cols-2">
          <Reveal>
            <div className="h-full rounded-2xl border border-white/10 bg-white/5 p-8">
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-xl font-semibold">Traditional Chatbot</h3>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/60">
                  Answers
                </span>
              </div>
              <ul className="space-y-3">
                {traditional.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-white/70">
                    <svg
                      className="h-5 w-5 shrink-0 text-white/30"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="relative h-full rounded-2xl border border-azure/40 bg-gradient-to-b from-deep/40 to-dark p-8 shadow-xl shadow-deep/20">
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-xl font-semibold text-white">AI Agent</h3>
                <span className="rounded-full bg-azure/20 px-3 py-1 text-xs font-medium text-azure">
                  Acts
                </span>
              </div>
              <ul className="space-y-3">
                {agent.map((item, i) => (
                  <li key={item} className="flex items-center gap-3 text-white/85">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-azure/20 text-xs font-semibold text-azure">
                      {i + 1}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <div className="mt-12 text-center">
          <Link href="/services/ai-agents" className="btn-accent">
            Explore AI Agents
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M3 10a.75.75 0 01.75-.75h10.6L10.3 5.1a.75.75 0 111.06-1.06l5.5 5.5a.75.75 0 010 1.06l-5.5 5.5a.75.75 0 01-1.06-1.06l4.05-4.05H3.75A.75.75 0 013 10z"
                clipRule="evenodd"
              />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
