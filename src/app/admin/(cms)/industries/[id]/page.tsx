import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { SectionForm } from "@/components/admin/SectionForm";
import type { Industry } from "@/types";

export const dynamic = "force-dynamic";

export default async function EditIndustryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const industry = await queryOne<Industry>(
    `SELECT i.*, seo.seo_title, seo.meta_description
     FROM industries i
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'industry' AND seo.entity_id = i.id
     WHERE i.id = ?`,
    [id]
  );
  if (!industry) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/industries" className="text-sm font-medium text-deep hover:underline">
          ← Back to industries
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">Edit Industry</h1>
      </div>
      <SectionForm type="industry" item={industry} />
    </div>
  );
}
