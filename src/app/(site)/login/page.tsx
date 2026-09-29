import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { getStudent, safeNextPath } from "@/lib/student-auth";
import { StudentAuthForm } from "@/components/lms/StudentAuthForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Sign in",
  description: "Sign in to continue your courses.",
  path: "/login",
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
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">Welcome back</h1>
          <p className="mb-8 mt-3 text-muted">Sign in to continue your courses.</p>
          <StudentAuthForm mode="login" next={next} />
        </div>
      </div>
    </section>
  );
}
