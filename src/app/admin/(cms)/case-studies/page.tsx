import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate } from "@/lib/db";
import { DeleteButton } from "@/components/admin/DeleteButton";

export const dynamic = "force-dynamic";

type Row = {
  id: number;
  title: string;
  slug: string;
  client: string | null;
  industry: string | null;
  status: string;
  published_at: string | null;
};

export default async function AdminCaseStudiesPage() {
  await requireAdmin();
  const caseStudies = await query<Row>(
    "SELECT id, title, slug, client, industry, status, published_at FROM case_studies ORDER BY id DESC"
  );

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Case Studies</h1>
          <p className="mt-1 text-sm text-muted">{caseStudies.length} case studies</p>
        </div>
        <Link href="/admin/case-studies/new" className="btn-primary">
          + New case study
        </Link>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Client</th>
              <th>Industry</th>
              <th>Status</th>
              <th>Published</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {caseStudies.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-muted">
                  No case studies yet.
                </td>
              </tr>
            )}
            {caseStudies.map((c) => (
              <tr key={c.id}>
                <td className="max-w-72">
                  <p className="truncate font-medium text-ink">{c.title}</p>
                  <p className="truncate text-xs text-muted">/{c.slug}</p>
                </td>
                <td className="text-muted">{c.client || "—"}</td>
                <td className="text-muted">{c.industry || "—"}</td>
                <td>
                  <span className={`badge ${c.status === "published" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
                    {c.status}
                  </span>
                </td>
                <td className="text-muted">{c.status === "published" ? formatDate(c.published_at) : "—"}</td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Link href={`/case-studies/#${c.slug}`} target="_blank" className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      View
                    </Link>
                    <Link href={`/admin/case-studies/${c.id}`} className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      Edit
                    </Link>
                    <DeleteButton endpoint={`/api/admin/case-studies/${c.id}`} label="case study" />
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
