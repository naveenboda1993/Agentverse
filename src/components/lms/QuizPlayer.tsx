"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PublicQuizQuestion } from "@/lib/lms/types";

type Result = {
  score: number;
  passed: boolean;
  pass_score: number;
  correct: number;
  total: number;
  results: { id: number; chosen: number | null; correct_index: number; is_correct: boolean; explanation: string | null }[];
  courseCompleted?: boolean;
  certificateCode?: string | null;
};

export function QuizPlayer({
  lessonId,
  questions,
  passScore,
  best,
  canSubmit,
  nextHref,
}: {
  lessonId: number;
  questions: PublicQuizQuestion[];
  passScore: number;
  best: { score: number; passed: number; attempts: number } | null;
  canSubmit: boolean;
  nextHref: string | null;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const allAnswered = questions.every((q) => answers[q.id] !== undefined);

  async function submit() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/lms/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId, answers }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not submit the quiz");
      return;
    }
    setResult(data as Result);
    window.scrollTo({ top: 0, behavior: "smooth" });
    router.refresh();
  }

  function retry() {
    setAnswers({});
    setResult(null);
  }

  if (questions.length === 0) {
    return <p className="rounded-xl bg-mist p-5 text-sm text-muted">This quiz has no questions yet.</p>;
  }

  const byId = new Map(result?.results.map((r) => [r.id, r]));

  return (
    <div className="space-y-6">
      {result ? (
        <div className={`rounded-2xl p-6 ${result.passed ? "bg-green-50" : "bg-amber-50"}`}>
          <p className={`text-2xl font-bold ${result.passed ? "text-green-700" : "text-amber-700"}`}>
            {result.score}% — {result.passed ? "Passed!" : "Not quite yet"}
          </p>
          <p className="mt-1 text-sm text-ink">
            {result.correct} of {result.total} correct · pass mark {result.pass_score}%
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {!result.passed && (
              <button type="button" onClick={retry} className="btn-primary">
                Try again
              </button>
            )}
            {result.passed && result.certificateCode && (
              <button type="button" onClick={() => router.push(`/certificates/${result.certificateCode}?new=1`)} className="btn-primary">
                🎉 Get your certificate
              </button>
            )}
            {result.passed && !result.certificateCode && nextHref && (
              <button type="button" onClick={() => router.push(nextHref)} className="btn-primary">
                Next lesson →
              </button>
            )}
          </div>
        </div>
      ) : (
        best && (
          <p className="rounded-xl bg-mist px-4 py-3 text-sm text-muted">
            Best score so far: <strong className="text-ink">{best.score}%</strong>
            {best.passed ? " — passed ✓" : ""} · {best.attempts} attempt{best.attempts === 1 ? "" : "s"}
          </p>
        )
      )}

      <ol className="space-y-5">
        {questions.map((q, qi) => {
          const r = byId.get(q.id);
          return (
            <li key={q.id} className="rounded-2xl border border-line bg-white p-5">
              <p className="font-semibold text-ink">
                {qi + 1}. {q.question}
              </p>
              <div className="mt-3 space-y-2">
                {q.options.map((opt, oi) => {
                  const chosen = (r ? r.chosen : answers[q.id]) === oi;
                  const isRight = r && r.correct_index === oi;
                  const cls = r
                    ? isRight
                      ? "border-green-400 bg-green-50"
                      : chosen
                        ? "border-red-300 bg-red-50"
                        : "border-line"
                    : chosen
                      ? "border-deep bg-mist"
                      : "border-line hover:border-azure";
                  return (
                    <label key={oi} className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-sm transition-colors ${cls}`}>
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        className="mt-0.5"
                        checked={chosen}
                        disabled={!!r || !canSubmit}
                        onChange={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                      />
                      <span className="text-ink">{opt}</span>
                    </label>
                  );
                })}
              </div>
              {r?.explanation && (
                <p className={`mt-3 text-sm ${r.is_correct ? "text-green-700" : "text-muted"}`}>{r.explanation}</p>
              )}
            </li>
          );
        })}
      </ol>

      {!result && canSubmit && (
        <div>
          <button type="button" onClick={submit} disabled={busy || !allAnswered} className="btn-primary disabled:opacity-60">
            {busy ? "Checking…" : "Submit answers"}
          </button>
          {!allAnswered && <p className="mt-2 text-xs text-muted">Answer every question to submit. Pass mark: {passScore}%.</p>}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      )}
    </div>
  );
}
