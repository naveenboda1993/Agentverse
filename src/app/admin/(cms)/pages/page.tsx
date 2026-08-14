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
  template: string;
  status: string;
  published_at: string | null;
  author: string | null;
};

export default async function AdminPagesPage() {
  await requireAdmin();
  const pages = await query<Row>(
    `SELECT p.id, p.title, p.slug, p.template, p.status, p.published_at, u.name AS author
     FROM pages p
     LEFT JOIN users u ON u.id = p.created_by
     ORDER BY p.id DESC`
  );

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Pages</h1>
          <p className="mt-1 text-sm text-muted">
            {pages.length} pages. Custom pages render at <code className="rounded bg-mist px-1 text-xs">/pages/[slug]</code>
          </p>
        </div>
        <Link href="/admin/pages/new" className="btn-primary">
          + New page
        </Link>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Template</th>
              <th>Status</th>
              <th>Author</th>
              <th>Published</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {pages.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-muted">
                  No pages yet.
                </td>
              </tr>
            )}
            {pages.map((p) => (
              <tr key={p.id}>
                <td className="max-w-72">
                  <p className="truncate font-medium text-ink">{p.title}</p>
                  <p className="truncate text-xs text-muted">/pages/{p.slug}</p>
                </td>
                <td className="text-muted">{p.template}</td>
                <td>
                  <span className={`badge ${p.status === "published" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
                    {p.status}
                  </span>
                </td>
                <td className="text-muted">{p.author || "—"}</td>
                <td className="text-muted">{p.status === "published" ? formatDate(p.published_at) : "—"}</td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Link href={`/pages/${p.slug}`} target="_blank" className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      View
                    </Link>
                    <Link href={`/admin/pages/${p.id}`} className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      Edit
                    </Link>
                    <DeleteButton endpoint={`/api/admin/pages/${p.id}`} label="page" />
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
