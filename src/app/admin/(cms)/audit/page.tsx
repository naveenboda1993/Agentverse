import { requireAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

type AuditRow = {
  id: number;
  user_name: string | null;
  user_id: number;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  new_value: string | null;
  created_at: string;
};

export default async function AdminAuditPage() {
  const user = await requireAdmin();
  if (user.role !== "admin") redirect("/admin");

  const logs = await query<AuditRow>(
    `SELECT a.*, u.name AS user_name
     FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
     ORDER BY a.id DESC LIMIT 300`
  );

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-ink">Audit Log</h1>
        <p className="mt-1 text-sm text-muted">Full history of admin actions</p>
      </div>

      <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>User</th>
                <th>Action</th>
                <th>Entity</th>
                <th>ID</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-muted">
                    No activity recorded yet.
                  </td>
                </tr>
              )}
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap text-muted">
                    {new Date(l.created_at).toLocaleString()}
                  </td>
                  <td className="text-muted">{l.user_name || l.user_id}</td>
                  <td>
                    <span className="badge bg-mist text-ink">{l.action}</span>
                  </td>
                  <td className="text-muted">{l.entity_type || "—"}</td>
                  <td className="text-muted">{l.entity_id || "—"}</td>
                  <td className="max-w-80 truncate text-xs text-muted">{l.new_value || "—"}</td>
                </tr>
              ))}
            </tbody>
        </table>
      </div>
    </div>
  );
}
