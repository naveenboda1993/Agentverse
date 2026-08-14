import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate } from "@/lib/db";
import { DeleteButton } from "@/components/admin/DeleteButton";

export const dynamic = "force-dynamic";

type Row = {
  id: number;
  content_title: string;
  target_keyword: string | null;
  content_type: string | null;
  category: string | null;
  publish_date: string | null;
  status: string;
  seo_score: number | null;
  aeo_status: string;
  geo_status: string;
  author_name: string | null;
};

const STATUS_COLORS: Record<string, string> = {
  idea: "bg-mist text-muted",
  draft: "bg-amber-50 text-amber-700",
  in_progress: "bg-blue-50 text-blue-700",
  review: "bg-purple-50 text-purple-700",
  scheduled: "bg-teal-50 text-teal-700",
  published: "bg-green-50 text-green-700",
};

export default async function AdminContentCalendarPage() {
  await requireAdmin();
  const items = await query<Row>(
    `SELECT cc.*, u.name AS author_name
     FROM content_calendar cc
     LEFT JOIN users u ON u.id = cc.author_id
     ORDER BY cc.publish_date ASC, cc.id DESC`
  );

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Content Calendar</h1>
          <p className="mt-1 text-sm text-muted">{items.length} planned entries</p>
        </div>
        <Link href="/admin/content-calendar/new" className="btn-primary">
          + New entry
        </Link>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Content</th>
              <th>Keyword</th>
              <th>Type</th>
              <th>Publish</th>
              <th>Status</th>
              <th>SEO</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sm text-muted">
                  No entries yet.
                </td>
              </tr>
            )}
            {items.map((i) => (
              <tr key={i.id}>
                <td className="max-w-64">
                  <p className="truncate font-medium text-ink">{i.content_title}</p>
                  <p className="truncate text-xs text-muted">{i.author_name || "Unassigned"}</p>
                </td>
                <td className="text-muted">{i.target_keyword || "—"}</td>
                <td className="text-muted">{i.content_type || "—"}</td>
                <td className="text-muted">{i.publish_date ? formatDate(i.publish_date) : "—"}</td>
                <td>
                  <span className={`badge ${STATUS_COLORS[i.status] || "bg-mist text-muted"}`}>
                    {i.status.replace("_", " ")}
                  </span>
                </td>
                <td className="text-muted">
                  {i.seo_score != null ? (
                    <span className="font-medium text-ink">{i.seo_score}</span>
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Link href={`/admin/content-calendar/${i.id}`} className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      Edit
                    </Link>
                    <DeleteButton endpoint={`/api/admin/content-calendar?id=${i.id}`} label="entry" />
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
