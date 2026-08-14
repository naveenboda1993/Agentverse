import { requireAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { UsersTable } from "@/components/admin/UsersTable";
import type { UserRow } from "@/components/admin/UsersTable";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const user = await requireAdmin();
  if (user.role !== "admin") redirect("/admin");
  const users = await query<UserRow>(
    `SELECT u.id, u.name, u.email, u.is_active, u.last_login_at, u.created_at, r.slug AS role
     FROM users u JOIN roles r ON r.id = u.role_id ORDER BY u.id ASC`
  );
  return <UsersTable users={users} currentUser={user} />;
}
