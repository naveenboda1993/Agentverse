import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { getStudent, safeNextPath } from "@/lib/student-auth";
import { StudentAuthForm } from "@/components/lms/StudentAuthForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Create your free account",
  description: "Create an account to enroll in courses, track your progress, submit tasks and earn certificates.",
  path: "/register",
  noindex: true,
});

export default async function StudentPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNextPath((await searchParams).next);
  if (await getStudent()) redirect(next);

  return (
    <section className="bg-mist pb-20 pt-32">
      <div className="container-x">
        <div className="mx-auto max-w-md">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
            AgentVerse Academy
          </p>
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">Start learning for free</h1>
          <p className="mb-8 mt-3 text-muted">Create an account to enroll in courses, track your progress, submit tasks and earn certificates.</p>
          <StudentAuthForm mode="register" next={next} />
        </div>
      </div>
    </section>
  );
}
