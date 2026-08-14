"use client";

import { useEffect, useRef } from "react";
import { animate, stagger } from "animejs";

const steps = [
  { label: "User Request", icon: "user" },
  { label: "AI Agent", icon: "agent" },
  { label: "Reasoning / Decision", icon: "brain" },
  { label: "Tools", icon: "tools" },
];

const systems = ["CRM", "Email", "Calendar", "Database", "Documents", "Analytics"];

const icons = {
  user: <path d="M12 12a4.5 4.5 0 100-9 4.5 4.5 0 000 9zm-7 9a7 7 0 0114 0" />,
  agent: (
    <>
      <circle cx="12" cy="8" r="5" />
      <path d="M4 20a8 8 0 0116 0" />
      <circle cx="17.5" cy="5.5" r="2.5" />
    </>
  ),
  brain: (
    <>
      <path d="M9 4a3 3 0 00-3 3v1a3 3 0 00-2 5 3 3 0 003 6 3 3 0 003 2" />
      <path d="M15 4a3 3 0 013 3v1a3 3 0 012 5 3 3 0 01-3 6 3 3 0 01-3 2" />
    </>
  ),
  tools: (
    <path d="M14.7 6.3a4.5 4.5 0 00-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 006-6L14.5 12 12 9.5l2.7-2.7z" />
  ),
  spark: <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />,
};

export function WorkflowAnimation() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lineRef = useRef<SVGLineElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      container.querySelectorAll("[data-node], [data-chip]").forEach((el) => {
        (el as HTMLElement).style.opacity = "1";
      });
      return;
    }

    const nodes = Array.from(container.querySelectorAll("[data-node]"));
    const chips = Array.from(container.querySelectorAll("[data-chip]"));
    const line = lineRef.current;
    if (line) {
      line.setAttribute("y2", String(container.clientHeight - 16));
    }

    const runSequence = () => {
      animate(nodes, {
        opacity: [0, 1],
        translateY: [14, 0],
        scale: [0.96, 1],
        delay: stagger(620, { start: 0 }),
        duration: 480,
        easing: "easeOutCubic",
        onComplete: () => {
          if (line) {
            const len = line.getTotalLength();
            line.style.strokeDasharray = String(len);
            line.style.strokeDashoffset = String(len);
            animate(line, {
              strokeDashoffset: 0,
              duration: 800,
              easing: "easeOutQuad",
            });
          }
          animate(chips, {
            opacity: [0, 1],
            translateY: [10, 0],
            delay: stagger(130, { start: 500 }),
            duration: 380,
            easing: "easeOutCubic",
          });
        },
      });
    };

    const reset = () => {
      nodes.forEach((el) => {
        (el as HTMLElement).style.opacity = "0";
      });
      chips.forEach((el) => {
        (el as HTMLElement).style.opacity = "0";
      });
    };

    let timer: ReturnType<typeof setInterval> | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            runSequence();
            timer = setInterval(() => {
              reset();
              runSequence();
            }, 10000);
            observer.unobserve(container);
          }
        });
      },
      { threshold: 0.25 }
    );
    observer.observe(container);

    return () => {
      observer.disconnect();
      if (timer) clearInterval(timer);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative mx-auto w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md"
      role="img"
      aria-label="Animated diagram showing a user request flowing through an AI Agent, reasoning, tools, business systems, and a result."
    >
      <div className="flex items-center justify-between pb-5">
        <p className="text-sm font-semibold text-white">AI Workflow</p>
        <span className="flex items-center gap-2 text-xs text-white/60">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          Live
        </span>
      </div>

      <div className="relative">
        <svg
          className="pointer-events-none absolute left-[27px] top-2 w-0.5"
          aria-hidden="true"
          width="2"
          height="16"
        >
          <line
            ref={lineRef}
            x1="1"
            y1="0"
            x2="1"
            y2="16"
            stroke="rgba(74,144,226,0.4)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div className="space-y-3">
          {steps.map((step, i) => (
            <div key={step.label} className="flex items-center gap-4">
              <div
                data-node
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-azure/30 bg-deep/60 text-azure shadow-lg shadow-deep/30"
              >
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
                  {icons[step.icon as keyof typeof icons]}
                </svg>
              </div>
              <div
                data-node
                className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3"
              >
                <p className="text-sm font-medium text-white">{step.label}</p>
                {i === 2 && (
                  <p className="mt-0.5 text-xs text-white/50">Planning with guardrails</p>
                )}
              </div>
            </div>
          ))}

          <div className="flex items-center gap-4">
            <div
              data-node
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white"
            >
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
                {icons.spark}
              </svg>
            </div>
            <div data-node className="flex-1">
              <p className="mb-2 text-sm font-medium text-white">Business Systems</p>
              <div className="flex flex-wrap gap-1.5">
                {systems.map((s) => (
                  <span
                    key={s}
                    data-chip
                    className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-white/70"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div
              data-node
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
            >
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
                <circle cx="12" cy="12" r="9" />
                <path d="M8 12.5l2.5 2.5L16 9.5" />
              </svg>
            </div>
            <div
              data-node
              className="flex-1 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3"
            >
              <p className="text-sm font-medium text-emerald-200">Result</p>
              <p className="mt-0.5 text-xs text-emerald-100/60">
                Task completed. Verified and reported.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
