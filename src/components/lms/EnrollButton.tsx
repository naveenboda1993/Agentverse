"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function EnrollButton({
  courseId,
  slug,
  signedIn,
  className = "btn-primary",
  label = "Enroll for free",
}: {
  courseId: number;
  slug: string;
  signedIn: boolean;
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function enroll() {
    if (!signedIn) {
      router.push(`/register?next=${encodeURIComponent(`/courses/${slug}?enroll=1`)}`);
      return;
    }
    setBusy(true);
    setError("");
    const res = await fetch("/api/lms/enroll", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Could not enroll");
      setBusy(false);
      return;
    }
    router.push(data.next || `/courses/${slug}/learn`);
    router.refresh();
  }

  return (
    <div>
      <button type="button" onClick={enroll} disabled={busy} className={`${className} disabled:opacity-60`}>
        {busy ? "Enrolling…" : label}
      </button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
