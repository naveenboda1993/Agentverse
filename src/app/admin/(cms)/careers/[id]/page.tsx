import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { JobForm } from "@/components/admin/JobForm";
import type { CareerJob } from "@/types";

export const dynamic = "force-dynamic";

export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const job = await queryOne<CareerJob>("SELECT * FROM career_jobs WHERE id = ?", [id]);
  if (!job) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/careers" className="text-sm font-medium text-deep hover:underline">
          ← Back to jobs
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">Edit Job</h1>
      </div>
      <JobForm job={job} />
    </div>
  );
}
