import Link from "next/link";
import { WorkflowAnimation } from "./WorkflowAnimation";
import { ctas } from "@/lib/site";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-dark text-white">
      <div className="absolute inset-0 grid-bg opacity-70" aria-hidden="true" />
      <div
        className="absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-deep/40 blur-3xl"
        aria-hidden="true"
      />
      <div className="container-x relative grid items-center gap-14 pb-20 pt-32 lg:grid-cols-2 lg:pb-28 lg:pt-40">
        <div>
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm text-white/80">
            <span className="h-2 w-2 rounded-full bg-azure" aria-hidden="true" />
            AI-first product engineering &amp; business automation
          </p>
          <h1 className="text-4xl font-bold leading-[1.1] sm:text-5xl lg:text-6xl">
            Build Smarter.
            <br />
            Automate Faster.
            <br />
            <span className="bg-gradient-to-r from-azure to-[#8ec1ff] bg-clip-text text-transparent">
              Grow with AI.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/70">
            AgentVerse Technologies builds AI Agents, AI Assistants, intelligent automation, and
            custom software solutions that help businesses turn complex workflows into intelligent
            systems.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/contact" className="btn-accent">
              {ctas.talkToExpert}
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M3 10a.75.75 0 01.75-.75h10.6L10.3 5.1a.75.75 0 111.06-1.06l5.5 5.5a.75.75 0 010 1.06l-5.5 5.5a.75.75 0 01-1.06-1.06l4.05-4.05H3.75A.75.75 0 013 10z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>
            <Link href="/services" className="btn-ghost-dark">
              {ctas.explore}
            </Link>
          </div>
          <dl className="mt-12 grid max-w-md grid-cols-3 gap-6">
            {[
              { value: "AI-first", label: "engineering" },
              { value: "8+", label: "solution areas" },
              { value: "6", label: "industries served" },
            ].map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="text-2xl font-bold text-white">{s.value}</dd>
                <dd className="mt-1 text-sm text-white/60">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <WorkflowAnimation />
      </div>
    </section>
  );
}
