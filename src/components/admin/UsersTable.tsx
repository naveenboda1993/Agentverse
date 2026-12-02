"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SessionUser } from "@/lib/auth";

export type UserRow = {
  id: number;
  name: string | null;
  email: string;
  role: string;
  is_active: number;
  last_login_at: string | null;
};

const ROLES = ["admin", "editor", "author", "viewer", "video"];

export function UsersTable({ users, currentUser }: { users: UserRow[]; currentUser: SessionUser }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", role: "author", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isAdmin = currentUser.role === "admin";

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not create user");
      return;
    }
    setForm({ name: "", email: "", role: "author", password: "" });
    router.refresh();
  }

  async function toggleActive(id: number, active: number) {
    await fetch(`/api/admin/users?id=${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: active ? 0 : 1 }),
    });
    router.refresh();
  }

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Users</h1>
          <p className="mt-1 text-sm text-muted">Only users with an admin role can manage users.</p>
        </div>
      </div>

      {isAdmin && (
        <form onSubmit={createUser} className="card mb-6 p-5">
          <h2 className="mb-4 text-base font-semibold text-ink">Add user</h2>
          <div className="grid gap-4 sm:grid-cols-5">
            <input
              className="input"
              placeholder="Full name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              className="input"
              type="email"
              placeholder="email@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <input
              className="input"
              type="password"
              autoComplete="new-password"
              placeholder="Password (min 8)"
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <select
              className="select"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
              {busy ? "Adding…" : "Add user"}
            </button>
          </div>
          <p className="mt-2 text-xs text-muted">
            Set a password (8+ characters) and share it with the user. If left empty, the default
            password changeme123 is used. Role <strong>video</strong> = can only use
            video.agentverseai.in (no admin panel).
          </p>
          {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}
        </form>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Last login</th>
              <th className="text-right">Active</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td className="font-medium text-ink">
                  {u.name || "—"}
                  {u.id === currentUser.id && (
                    <span className="badge ml-2 bg-deep text-white">you</span>
                  )}
                </td>
                <td className="text-muted">{u.email}</td>
                <td>
                  <span className="badge bg-mist text-ink">{u.role}</span>
                </td>
                <td className="text-muted">
                  {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : "Never"}
                </td>
                <td>
                  <div className="flex justify-end">
                    {isAdmin && u.id !== currentUser.id ? (
                      <button
                        onClick={() => toggleActive(u.id, u.is_active)}
                        className={`badge ${
                          u.is_active ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {u.is_active ? "Active" : "Disabled"}
                      </button>
                    ) : (
                      <span
                        className={`badge ${u.is_active ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
                      >
                        {u.is_active ? "Active" : "Disabled"}
                      </span>
                    )}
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
