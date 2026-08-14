import Link from "next/link";
import { JobForm } from "@/components/admin/JobForm";

export const dynamic = "force-dynamic";

export default function NewJobPage() {
  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/careers" className="text-sm font-medium text-deep hover:underline">
          ← Back to jobs
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">New Job</h1>
      </div>
      <JobForm />
    </div>
  );
}
