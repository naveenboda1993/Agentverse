import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { DeleteButton } from "@/components/admin/DeleteButton";

export const dynamic = "force-dynamic";

type Row = { id: number; title: string; slug: string; icon: string | null; status: string; sort_order: number };

export default async function AdminServicesPage() {
  await requireAdmin();
  const services = await query<Row>(
    "SELECT id, title, slug, icon, status, sort_order FROM services ORDER BY sort_order ASC, id ASC"
  );

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Services</h1>
          <p className="mt-1 text-sm text-muted">{services.length} services</p>
        </div>
        <Link href="/admin/services/new" className="btn-primary">
          + New service
        </Link>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Icon</th>
              <th>Status</th>
              <th>Order</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {services.length === 0 && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-sm text-muted">
                  No services yet.
                </td>
              </tr>
            )}
            {services.map((s) => (
              <tr key={s.id}>
                <td className="max-w-72">
                  <p className="truncate font-medium text-ink">{s.title}</p>
                  <p className="truncate text-xs text-muted">/{s.slug}</p>
                </td>
                <td className="text-muted">{s.icon || "—"}</td>
                <td>
                  <span className={`badge ${s.status === "published" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
                    {s.status}
                  </span>
                </td>
                <td className="text-muted">{s.sort_order}</td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Link href={`/services/${s.slug}`} target="_blank" className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      View
                    </Link>
                    <Link href={`/admin/services/${s.id}`} className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      Edit
                    </Link>
                    <DeleteButton endpoint={`/api/admin/services/${s.id}`} label="service" />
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
