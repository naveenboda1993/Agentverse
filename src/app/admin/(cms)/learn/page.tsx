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
  category: string;
  status: string;
  published_at: string | null;
  reading_time: number | null;
  author: string | null;
};

export default async function AdminLearnPage() {
  await requireAdmin();
  const articles = await query<Row>(
    `SELECT a.id, a.title, a.slug, a.category, a.status, a.published_at, a.reading_time,
            u.name AS author
     FROM educational_articles a
     LEFT JOIN users u ON u.id = a.author_id
     ORDER BY a.id DESC`
  );

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Learning Hub</h1>
          <p className="mt-1 text-sm text-muted">{articles.length} articles</p>
        </div>
        <Link href="/admin/learn/new" className="btn-primary">
          + New article
        </Link>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Status</th>
              <th>Author</th>
              <th>Published</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {articles.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-muted">
                  No articles yet.
                </td>
              </tr>
            )}
            {articles.map((a) => (
              <tr key={a.id}>
                <td className="max-w-72">
                  <p className="truncate font-medium text-ink">{a.title}</p>
                  <p className="truncate text-xs text-muted">/{a.slug}</p>
                </td>
                <td className="text-muted">{a.category}</td>
                <td>
                  <span className={`badge ${a.status === "published" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
                    {a.status}
                  </span>
                </td>
                <td className="text-muted">{a.author || "—"}</td>
                <td className="text-muted">{a.status === "published" ? formatDate(a.published_at) : "—"}</td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Link
                      href={`/learn/${a.category.replace(/\s+/g, "-")}/${a.slug}`}
                      target="_blank"
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist"
                    >
                      View
                    </Link>
                    <Link href={`/admin/learn/${a.id}`} className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      Edit
                    </Link>
                    <DeleteButton endpoint={`/api/admin/learn/${a.id}`} label="article" />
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
