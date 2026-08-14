import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { CaseStudyForm } from "@/components/admin/CaseStudyForm";
import type { CaseStudy } from "@/types";

export const dynamic = "force-dynamic";

export default async function EditCaseStudyPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const caseStudy = await queryOne<CaseStudy>(
    `SELECT cs.*, seo.seo_title, seo.meta_description
     FROM case_studies cs
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'case_study' AND seo.entity_id = cs.id
     WHERE cs.id = ?`,
    [id]
  );
  if (!caseStudy) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/case-studies" className="text-sm font-medium text-deep hover:underline">
          ← Back to case studies
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">Edit Case Study</h1>
      </div>
      <CaseStudyForm caseStudy={caseStudy} />
    </div>
  );
}
