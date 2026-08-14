import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { DeleteButton } from "@/components/admin/DeleteButton";
import type { CareerJob } from "@/types";

export const dynamic = "force-dynamic";

type JobRow = CareerJob & { applications: number };

export default async function AdminCareersPage() {
  await requireAdmin();
  const jobs = await query<JobRow>(
    `SELECT j.*, (SELECT COUNT(*) FROM career_applications a WHERE a.job_id = j.id) AS applications
     FROM career_jobs j ORDER BY j.id DESC`
  );

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Job Listings</h1>
          <p className="mt-1 text-sm text-muted">{jobs.length} roles on the careers page</p>
        </div>
        <div className="flex gap-3">
          <Link href="/admin/applications" className="btn-outline text-sm">
            Applications
          </Link>
          <Link href="/admin/careers/new" className="btn-primary">
            + New job
          </Link>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Department</th>
              <th>Location</th>
              <th>Type</th>
              <th>Apps</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {jobs.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-muted">
                  No jobs yet.
                </td>
              </tr>
            )}
            {jobs.map((j) => (
              <tr key={j.id} className={!j.is_active ? "opacity-50" : ""}>
                <td>
                  <p className="font-medium text-ink">{j.title}</p>
                  <p className="text-xs text-muted">{j.employment_type}</p>
                </td>
                <td className="text-muted">{j.department || "—"}</td>
                <td className="text-muted">{j.location || "Remote"}</td>
                <td className="text-muted">{j.employment_type || "—"}</td>
                <td className="text-muted">{j.applications}</td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Link
                      href={`/careers`}
                      target="_blank"
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist"
                    >
                      View
                    </Link>
                    <Link
                      href={`/admin/careers/${j.id}`}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist"
                    >
                      Edit
                    </Link>
                    <DeleteButton
                      endpoint={`/api/admin/jobs?id=${j.id}`}
                      label={`job "${j.title}"`}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
