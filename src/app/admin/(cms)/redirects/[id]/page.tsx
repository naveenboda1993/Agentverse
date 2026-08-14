import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { RedirectForm } from "@/components/admin/RedirectForm";

export const dynamic = "force-dynamic";

type Redirect = { id: number; source: string; destination: string; status_code: number; is_active: number };

export default async function EditRedirectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const redirect = await queryOne<Redirect>("SELECT * FROM redirects WHERE id = ?", [id]);
  if (!redirect) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/redirects" className="text-sm font-medium text-deep hover:underline">
          ← Back to redirects
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">Edit Redirect</h1>
      </div>
      <RedirectForm redirect={redirect} />
    </div>
  );
}
