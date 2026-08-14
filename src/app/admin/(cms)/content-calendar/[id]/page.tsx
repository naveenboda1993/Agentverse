import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { ContentCalendarForm } from "@/components/admin/ContentCalendarForm";

export const dynamic = "force-dynamic";

type Entry = {
  id: number;
  content_title: string;
  target_keyword: string | null;
  content_type: string | null;
  category: string | null;
  author_id: number | null;
  publish_date: string | null;
  status: string;
  seo_score: number | null;
  aeo_status: string;
  geo_status: string;
  internal_links: string | null;
  external_references: string | null;
};

export default async function EditContentCalendarPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [entry, users] = await Promise.all([
    queryOne<Entry>("SELECT * FROM content_calendar WHERE id = ?", [id]),
    query<{ id: number; name: string }>("SELECT id, name FROM users ORDER BY name"),
  ]);
  if (!entry) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/content-calendar" className="text-sm font-medium text-deep hover:underline">
          ← Back to content calendar
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">Edit Entry</h1>
      </div>
      <ContentCalendarForm entry={entry} users={users} />
    </div>
  );
}
