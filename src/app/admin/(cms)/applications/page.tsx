import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { AppTable } from "@/components/admin/AppTable";
import type { App } from "@/components/admin/AppTable";

export const dynamic = "force-dynamic";

export default async function AdminApplicationsPage() {
  await requireAdmin();
  const applications = await query<App>(
    `SELECT a.*, j.title AS job_title
     FROM career_applications a LEFT JOIN career_jobs j ON j.id = a.job_id
     ORDER BY a.id DESC LIMIT 200`
  );
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-ink">Job Applications</h1>
        <p className="mt-1 text-sm text-muted">Resumes submitted through the careers page</p>
      </div>
      <AppTable initialApplications={applications} />
    </div>
  );
}
