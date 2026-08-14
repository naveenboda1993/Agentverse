import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { DeleteButton } from "@/components/admin/DeleteButton";

export const dynamic = "force-dynamic";

type Row = { id: number; source: string; destination: string; status_code: number; is_active: number };

export default async function AdminRedirectsPage() {
  await requireAdmin();
  const redirects = await query<Row>("SELECT * FROM redirects ORDER BY id DESC LIMIT 500");

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Redirects</h1>
          <p className="mt-1 text-sm text-muted">
            {redirects.length} redirects. Applied automatically on the public site.
          </p>
        </div>
        <Link href="/admin/redirects/new" className="btn-primary">
          + New redirect
        </Link>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Source</th>
              <th>Destination</th>
              <th>Code</th>
              <th>Active</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {redirects.length === 0 && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-sm text-muted">
                  No redirects yet.
                </td>
              </tr>
            )}
            {redirects.map((r) => (
              <tr key={r.id}>
                <td className="max-w-56">
                  <p className="truncate font-medium text-ink">{r.source}</p>
                </td>
                <td className="max-w-56">
                  <p className="truncate text-muted">{r.destination}</p>
                </td>
                <td className="text-muted">{r.status_code}</td>
                <td>
                  <span className={`badge ${r.is_active ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
                    {r.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Link href={`/admin/redirects/${r.id}`} className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      Edit
                    </Link>
                    <DeleteButton endpoint={`/api/admin/redirects?id=${r.id}`} label="redirect" />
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
