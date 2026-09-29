"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon } from "./LessonIcon";

export function MarkCompleteButton({
  lessonId,
  completed,
  nextHref,
}: {
  lessonId: number;
  completed: boolean;
  nextHref: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function complete() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/lms/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Could not save progress");
      setBusy(false);
      return;
    }
    if (data.courseCompleted && data.certificateCode) router.push(`/certificates/${data.certificateCode}?new=1`);
    else if (nextHref) router.push(nextHref);
    router.refresh();
    setBusy(false);
  }

  if (completed) {
    return (
      <span className="inline-flex items-center gap-2 rounded-lg bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-700">
        <CheckIcon /> Completed
      </span>
    );
  }
  return (
    <div>
      <button type="button" onClick={complete} disabled={busy} className="btn-primary disabled:opacity-60">
        {busy ? "Saving…" : nextHref ? "Mark complete & continue" : "Mark complete"}
      </button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
