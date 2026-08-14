"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeleteButton({
  endpoint,
  label,
  method = "DELETE",
  confirmMessage,
}: {
  endpoint: string;
  label: string;
  method?: "DELETE" | "POST";
  confirmMessage?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handle() {
    if (!window.confirm(confirmMessage || `Delete ${label}? This cannot be undone.`)) return;
    setBusy(true);
    const res = await fetch(endpoint, { method });
    if (res.ok) {
      router.refresh();
    } else {
      setBusy(false);
      alert("Action failed");
    }
  }

  return (
    <button
      onClick={handle}
      disabled={busy}
      className="rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
    >
      {busy ? "…" : "Delete"}
    </button>
  );
}
