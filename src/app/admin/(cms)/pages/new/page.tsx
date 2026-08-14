import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { PageForm } from "@/components/admin/PageForm";

export const dynamic = "force-dynamic";

export default async function NewPagePage() {
  await requireAdmin();
  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/pages" className="text-sm font-medium text-deep hover:underline">
          ← Back to pages
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">New Page</h1>
      </div>
      <PageForm />
    </div>
  );
}
