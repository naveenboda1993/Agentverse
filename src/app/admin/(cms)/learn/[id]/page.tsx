import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { LearnForm } from "@/components/admin/LearnForm";
import type { EducationalArticle } from "@/types";

export const dynamic = "force-dynamic";

export default async function EditLearnPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const article = await queryOne<EducationalArticle>(
    `SELECT a.*, seo.seo_title, seo.meta_description
     FROM educational_articles a
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'learn' AND seo.entity_id = a.id
     WHERE a.id = ?`,
    [id]
  );
  if (!article) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/learn" className="text-sm font-medium text-deep hover:underline">
          ← Back to Learning Hub
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">Edit Article</h1>
      </div>
      <LearnForm article={article} />
    </div>
  );
}
