import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { PageForm } from "@/components/admin/PageForm";

export const dynamic = "force-dynamic";

type PageRecord = {
  id: number;
  title: string;
  slug: string;
  content: string | null;
  template: string;
  status: string;
  seo_title?: string;
  meta_description?: string;
};

export default async function EditPagePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const page = await queryOne<PageRecord>(
    `SELECT p.*, seo.seo_title, seo.meta_description
     FROM pages p
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'page' AND seo.entity_id = p.id
     WHERE p.id = ?`,
    [id]
  );
  if (!page) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/pages" className="text-sm font-medium text-deep hover:underline">
          ← Back to pages
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">Edit Page</h1>
      </div>
      <PageForm page={page} />
    </div>
  );
}
