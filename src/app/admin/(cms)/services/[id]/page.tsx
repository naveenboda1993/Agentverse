import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { SectionForm } from "@/components/admin/SectionForm";
import type { Service } from "@/types";

export const dynamic = "force-dynamic";

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const service = await queryOne<Service>(
    `SELECT s.*, seo.seo_title, seo.meta_description
     FROM services s
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'service' AND seo.entity_id = s.id
     WHERE s.id = ?`,
    [id]
  );
  if (!service) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/services" className="text-sm font-medium text-deep hover:underline">
          ← Back to services
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">Edit Service</h1>
      </div>
      <SectionForm type="service" item={service} />
    </div>
  );
}
