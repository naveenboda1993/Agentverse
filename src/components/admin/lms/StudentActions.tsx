"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function StudentActions({ id, active }: { id: number; active: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function send(body: Record<string, unknown>) {
    setBusy(true);
    const res = await fetch("/api/admin/lms/students", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...body }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      alert(data.error || "Action failed");
      return false;
    }
    router.refresh();
    return true;
  }

  async function resetPassword() {
    const pw = window.prompt("New password for this learner (min 8 characters). Share it with them securely.");
    if (!pw) return;
    if (await send({ new_password: pw })) alert("Password updated.");
  }

  return (
    <div className="flex justify-end gap-2">
      <button type="button" disabled={busy} onClick={resetPassword} className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
        Set password
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => send({ is_active: !active })}
        className={`rounded-lg px-2.5 py-1 text-xs font-medium ${active ? "text-red-600 hover:bg-red-50" : "text-green-700 hover:bg-green-50"}`}
      >
        {active ? "Disable" : "Enable"}
      </button>
    </div>
  );
}
