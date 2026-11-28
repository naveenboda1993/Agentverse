import type { Metadata } from "next";
import { getActiveJobs } from "@/lib/content";
import { buildMetadata } from "@/lib/seo";
import { JsonLd, breadcrumbSchema } from "@/lib/schema";
import { Markdown } from "@/components/Markdown";
import { JobApplicationForm } from "@/components/careers/JobApplicationForm";
import { CtaSection } from "@/components/home/FaqSection";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Careers — AI & Software Jobs in Hyderabad",
  description:
    "Join AgentVerse in Hyderabad. We hire AI engineers, full-stack developers and product-minded people who care about building software that works.",
  path: "/careers",
});

export default async function CareersPage() {
  const jobs = await getActiveJobs();

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "Careers", href: "/careers" },
        ])}
      />
      <section className="bg-mist pb-12 pt-32">
        <div className="container-x">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
            Careers
          </p>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">
            Build Intelligent Software With Us
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            We are an AI-first engineering team. We hire people who care about quality, security,
            and products that actually work.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-x">
          {jobs.length === 0 && (
            <div className="rounded-2xl border border-line bg-white p-12 text-center">
              <p className="text-lg font-semibold text-ink">No open positions right now</p>
              <p className="mt-2 text-sm text-muted">
                We are always interested in great engineers. Email your resume to{" "}
                <a href="mailto:agentverse26@gmail.com" className="font-semibold text-deep">
                  agentverse26@gmail.com
                </a>
                .
              </p>
            </div>
          )}

          <div className="grid gap-8 lg:grid-cols-2">
            {jobs.map((job) => (
              <div key={job.id} className="rounded-3xl border border-line bg-white p-8">
                <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-deep/10 px-3 py-1 font-semibold text-deep">
                    {job.department}
                  </span>
                  <span className="rounded-full bg-mist px-3 py-1 text-muted">
                    {job.employment_type}
                  </span>
                  <span className="rounded-full bg-mist px-3 py-1 text-muted">{job.location}</span>
                </div>
                <h2 className="text-xl font-bold text-ink">{job.title}</h2>
                <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted">
                  <span>Experience: {job.experience}</span>
                  <span>Skills: {job.skills}</span>
                </div>

                <div className="mt-6 space-y-6">
                  {job.description && <Markdown>{job.description}</Markdown>}
                  {job.responsibilities && (
                    <div>
                      <h3 className="mb-2 text-base font-semibold text-ink">Responsibilities</h3>
                      <Markdown>{job.responsibilities}</Markdown>
                    </div>
                  )}
                  {job.requirements && (
                    <div>
                      <h3 className="mb-2 text-base font-semibold text-ink">Requirements</h3>
                      <Markdown>{job.requirements}</Markdown>
                    </div>
                  )}
                </div>

                <div className="mt-8 border-t border-line pt-8">
                  <h3 className="mb-5 text-base font-semibold text-ink">Apply for this role</h3>
                  <JobApplicationForm jobId={job.id} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaSection />
    </>
  );
}
