"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Lesson, LessonType, QuizQuestion } from "@/lib/lms/types";
import { toEmbedUrl } from "@/lib/lms/video";
import { RichTextEditor } from "../RichTextEditor";

type QuestionDraft = { question: string; options: string[]; correct_index: number; explanation: string };

const CONTENT_LABEL: Record<LessonType, string> = {
  video: "Lesson notes (shown under the video)",
  text: "Lesson content",
  quiz: "Instructions (shown above the questions)",
  assignment: "Assignment brief",
};

export function LessonEditor({
  courseId,
  lesson,
  modules,
  questions,
}: {
  courseId: number;
  lesson: Lesson;
  modules: { id: number; title: string }[];
  questions: QuizQuestion[];
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: lesson.title,
    module_id: lesson.module_id,
    lesson_type: lesson.lesson_type,
    video_url: lesson.video_url || "",
    duration_minutes: lesson.duration_minutes ?? "",
    content: lesson.content || "",
    is_preview: !!lesson.is_preview,
    pass_score: lesson.pass_score ?? 70,
  });
  const [qs, setQs] = useState<QuestionDraft[]>(
    questions.map((q) => ({
      question: q.question,
      options: q.options,
      correct_index: q.correct_index,
      explanation: q.explanation || "",
    }))
  );
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }
  function updateQ(i: number, patch: Partial<QuestionDraft>) {
    setQs((list) => list.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
    setSaved(false);
  }

  const embed = form.lesson_type === "video" && form.video_url ? toEmbedUrl(form.video_url) : null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch(`/api/admin/lessons/${lesson.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        duration_minutes: form.duration_minutes === "" ? null : Number(form.duration_minutes),
        pass_score: Number(form.pass_score) || 70,
        questions: form.lesson_type === "quiz" ? qs : undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Could not save lesson");
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={save} className="card max-w-4xl p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">Title</label>
          <input className="input" value={form.title} onChange={(e) => set("title", e.target.value)} required />
        </div>
        <div>
          <label className="label">Type</label>
          <select className="select" value={form.lesson_type} onChange={(e) => set("lesson_type", e.target.value as LessonType)}>
            <option value="video">Video (recorded)</option>
            <option value="text">Reading (text)</option>
            <option value="quiz">Quiz</option>
            <option value="assignment">Assignment / task</option>
          </select>
        </div>
        <div>
          <label className="label">Module</label>
          <select className="select" value={form.module_id} onChange={(e) => set("module_id", Number(e.target.value))}>
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Duration (minutes)</label>
          <input
            className="input"
            type="number"
            min={0}
            value={form.duration_minutes}
            onChange={(e) => set("duration_minutes", e.target.value === "" ? "" : Number(e.target.value))}
          />
        </div>
        <label className="mt-7 flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={form.is_preview} onChange={(e) => set("is_preview", e.target.checked)} />
          Free preview (visible without enrolling)
        </label>
      </div>

      {form.lesson_type === "video" && (
        <div className="mt-5 rounded-xl border border-line bg-mist/50 p-4">
          <label className="label">Video link</label>
          <input
            className="input"
            placeholder="https://youtu.be/…  ·  https://vimeo.com/…  ·  https://iframe.mediadelivery.net/embed/…"
            value={form.video_url}
            onChange={(e) => set("video_url", e.target.value)}
          />
          <p className="mt-1 text-xs text-muted">
            YouTube (use &ldquo;Unlisted&rdquo;), Vimeo (private with embed allowed on agentverseai.in) or Bunny Stream.
          </p>
          {form.video_url && !embed && (
            <p className="mt-2 text-sm font-medium text-red-600">This link isn&apos;t a supported YouTube, Vimeo or Bunny URL.</p>
          )}
          {embed && (
            <div className="relative mt-3 aspect-video max-w-xl overflow-hidden rounded-lg bg-dark">
              <iframe src={embed} title="Preview" className="absolute inset-0 h-full w-full" allowFullScreen />
            </div>
          )}
        </div>
      )}

      <div className="mt-5">
        <label className="label">{CONTENT_LABEL[form.lesson_type]}</label>
        <RichTextEditor value={form.content} onChange={(v) => set("content", v)} />
      </div>

      {form.lesson_type === "quiz" && (
        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-ink">Questions ({qs.length})</h3>
              <p className="text-xs text-muted">Multiple choice, one correct answer. Learners see explanations after submitting.</p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm text-ink">Pass mark</label>
              <input
                className="input w-20"
                type="number"
                min={1}
                max={100}
                value={form.pass_score}
                onChange={(e) => set("pass_score", Number(e.target.value))}
              />
              <span className="text-sm text-muted">%</span>
            </div>
          </div>
          <ol className="space-y-4">
            {qs.map((q, i) => (
              <li key={i} className="rounded-xl border border-line p-4">
                <div className="flex items-start gap-2">
                  <span className="mt-2 text-sm font-semibold text-muted">{i + 1}.</span>
                  <textarea
                    className="textarea flex-1"
                    rows={2}
                    placeholder="Question"
                    value={q.question}
                    onChange={(e) => updateQ(i, { question: e.target.value })}
                  />
                </div>
                <div className="mt-3 space-y-2 pl-6">
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${i}`}
                        checked={q.correct_index === oi}
                        onChange={() => updateQ(i, { correct_index: oi })}
                        title="Correct answer"
                      />
                      <input
                        className="input flex-1"
                        placeholder={`Option ${oi + 1}`}
                        value={opt}
                        onChange={(e) => updateQ(i, { options: q.options.map((o, k) => (k === oi ? e.target.value : o)) })}
                      />
                      {q.options.length > 2 && (
                        <button
                          type="button"
                          className="text-xs text-red-600"
                          onClick={() =>
                            updateQ(i, {
                              options: q.options.filter((_, k) => k !== oi),
                              correct_index: q.correct_index === oi ? 0 : q.correct_index > oi ? q.correct_index - 1 : q.correct_index,
                            })
                          }
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                  <p className="text-xs text-muted">Select the radio button next to the correct answer.</p>
                  {q.options.length < 8 && (
                    <button type="button" className="text-xs font-semibold text-deep" onClick={() => updateQ(i, { options: [...q.options, ""] })}>
                      + Add option
                    </button>
                  )}
                  <input
                    className="input mt-2"
                    placeholder="Explanation (optional, shown after submitting)"
                    value={q.explanation}
                    onChange={(e) => updateQ(i, { explanation: e.target.value })}
                  />
                </div>
                <div className="mt-3 flex justify-end gap-3 text-xs">
                  <button
                    type="button"
                    className="font-medium text-muted disabled:opacity-30"
                    disabled={i === 0}
                    onClick={() => setQs((l) => { const n = [...l]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })}
                  >
                    ↑ Up
                  </button>
                  <button type="button" className="font-medium text-red-600" onClick={() => setQs((l) => l.filter((_, k) => k !== i))}>
                    Remove question
                  </button>
                </div>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="btn-outline mt-4"
            onClick={() => setQs((l) => [...l, { question: "", options: ["", "", "", ""], correct_index: 0, explanation: "" }])}
          >
            + Add question
          </button>
        </div>
      )}

      {error && <p className="mt-5 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">{error}</p>}
      {saved && <p className="mt-5 rounded-lg bg-green-50 px-3.5 py-2.5 text-sm font-medium text-green-700">Lesson saved.</p>}

      <div className="mt-6 flex flex-wrap gap-3">
        <button type="submit" disabled={loading} className="btn-primary disabled:opacity-60">
          {loading ? "Saving…" : "Save lesson"}
        </button>
        <button type="button" className="btn-outline" onClick={() => router.push(`/admin/courses/${courseId}`)}>
          Back to curriculum
        </button>
      </div>
    </form>
  );
}
