import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { DeleteButton } from "@/components/admin/DeleteButton";

export const dynamic = "force-dynamic";

type Row = { id: number; title: string; slug: string; status: string; sort_order: number };

export default async function AdminIndustriesPage() {
  await requireAdmin();
  const industries = await query<Row>(
    "SELECT id, title, slug, status, sort_order FROM industries ORDER BY sort_order ASC, id ASC"
  );

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Industries</h1>
          <p className="mt-1 text-sm text-muted">{industries.length} industries</p>
        </div>
        <Link href="/admin/industries/new" className="btn-primary">
          + New industry
        </Link>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th>Order</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {industries.length === 0 && (
              <tr>
                <td colSpan={4} className="py-10 text-center text-sm text-muted">
                  No industries yet.
                </td>
              </tr>
            )}
            {industries.map((i) => (
              <tr key={i.id}>
                <td className="max-w-72">
                  <p className="truncate font-medium text-ink">{i.title}</p>
                  <p className="truncate text-xs text-muted">/{i.slug}</p>
                </td>
                <td>
                  <span className={`badge ${i.status === "published" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
                    {i.status}
                  </span>
                </td>
                <td className="text-muted">{i.sort_order}</td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Link href={`/industries/${i.slug}`} target="_blank" className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      View
                    </Link>
                    <Link href={`/admin/industries/${i.id}`} className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      Edit
                    </Link>
                    <DeleteButton endpoint={`/api/admin/industries/${i.id}`} label="industry" />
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
