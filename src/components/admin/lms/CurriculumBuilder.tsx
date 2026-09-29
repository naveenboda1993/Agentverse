"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { LessonType, OutlineModule } from "@/lib/lms/types";
import { LESSON_TYPE_LABEL } from "@/lib/lms/types";
import { LessonIcon } from "@/components/lms/LessonIcon";

type Order = { id: number; lessons: number[] }[];

export function CurriculumBuilder({ courseId, outline }: { courseId: number; outline: OutlineModule[] }) {
  const router = useRouter();
  const [modules, setModules] = useState(outline);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [newModule, setNewModule] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [newLesson, setNewLesson] = useState<Record<number, { title: string; type: LessonType }>>({});

  async function call(url: string, init: RequestInit) {
    setBusy(true);
    setError("");
    const res = await fetch(url, {
      ...init,
      headers: init.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Action failed");
      return null;
    }
    return data;
  }

  async function saveOrder(next: OutlineModule[]) {
    setModules(next);
    const order: Order = next.map((m) => ({ id: m.id, lessons: m.lessons.map((l) => l.id) }));
    if (await call(`/api/admin/courses/${courseId}/reorder`, { method: "POST", body: JSON.stringify({ modules: order }) })) {
      router.refresh();
    }
  }

  function moveModule(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= modules.length) return;
    const next = [...modules];
    [next[index], next[target]] = [next[target], next[index]];
    void saveOrder(next);
  }

  function moveLesson(mi: number, li: number, dir: -1 | 1) {
    const next = modules.map((m) => ({ ...m, lessons: [...m.lessons] }));
    const lessons = next[mi].lessons;
    const target = li + dir;
    if (target >= 0 && target < lessons.length) {
      [lessons[li], lessons[target]] = [lessons[target], lessons[li]];
    } else if (dir === -1 && mi > 0) {
      next[mi - 1].lessons.push(lessons.splice(li, 1)[0]); // move to end of previous module
    } else if (dir === 1 && mi < next.length - 1) {
      next[mi + 1].lessons.unshift(lessons.splice(li, 1)[0]); // move to start of next module
    } else return;
    void saveOrder(next);
  }

  async function addModule(e: React.FormEvent) {
    e.preventDefault();
    if (!newModule.trim()) return;
    if (await call(`/api/admin/courses/${courseId}/modules`, { method: "POST", body: JSON.stringify({ title: newModule }) })) {
      setNewModule("");
      router.refresh();
    }
  }

  async function renameModule(id: number) {
    if (
      await call(`/api/admin/courses/${courseId}/modules?moduleId=${id}`, {
        method: "PUT",
        body: JSON.stringify({ title: editTitle }),
      })
    ) {
      setEditing(null);
      router.refresh();
    }
  }

  async function deleteModule(m: OutlineModule) {
    if (!window.confirm(`Delete module "${m.title}" and its ${m.lessons.length} lesson(s)? Learner progress on them is lost.`)) return;
    if (await call(`/api/admin/courses/${courseId}/modules?moduleId=${m.id}`, { method: "DELETE" })) router.refresh();
  }

  async function addLesson(moduleId: number) {
    const draft = newLesson[moduleId];
    if (!draft?.title.trim()) return;
    const data = await call(`/api/admin/courses/${courseId}/lessons`, {
      method: "POST",
      body: JSON.stringify({ module_id: moduleId, title: draft.title, lesson_type: draft.type }),
    });
    if (data) router.push(`/admin/courses/${courseId}/lessons/${data.id}`);
  }

  async function deleteLesson(id: number, title: string) {
    if (!window.confirm(`Delete lesson "${title}"?`)) return;
    if (await call(`/api/admin/lessons/${id}`, { method: "DELETE" })) router.refresh();
  }

  const iconBtn = "rounded-md px-2 py-1 text-xs text-muted hover:bg-mist hover:text-ink disabled:opacity-30";

  return (
    <div className="max-w-4xl space-y-5">
      {error && <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">{error}</p>}

      {modules.length === 0 && (
        <div className="card p-8 text-center text-sm text-muted">
          No modules yet. Add your first module (e.g. &ldquo;Introduction&rdquo;) below, then add video, reading, quiz and
          assignment lessons to it.
        </div>
      )}

      {modules.map((m, mi) => (
        <div key={m.id} className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-mist/60 px-4 py-3">
            {editing === m.id ? (
              <form
                className="flex flex-1 gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void renameModule(m.id);
                }}
              >
                <input className="input flex-1" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} autoFocus />
                <button className="btn-primary px-3 py-1.5 text-sm" disabled={busy}>Save</button>
                <button type="button" className="btn-outline px-3 py-1.5 text-sm" onClick={() => setEditing(null)}>Cancel</button>
              </form>
            ) : (
              <>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-azure">Module {mi + 1}</p>
                  <p className="truncate font-semibold text-ink">{m.title}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button className={iconBtn} disabled={busy || mi === 0} onClick={() => moveModule(mi, -1)} title="Move up">↑</button>
                  <button className={iconBtn} disabled={busy || mi === modules.length - 1} onClick={() => moveModule(mi, 1)} title="Move down">↓</button>
                  <button
                    className={iconBtn}
                    onClick={() => {
                      setEditing(m.id);
                      setEditTitle(m.title);
                    }}
                  >
                    Rename
                  </button>
                  <button className="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50" disabled={busy} onClick={() => deleteModule(m)}>
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>

          <ul className="divide-y divide-line">
            {m.lessons.length === 0 && <li className="px-4 py-4 text-sm text-muted">No lessons in this module yet.</li>}
            {m.lessons.map((l, li) => (
              <li key={l.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mist text-deep">
                  <LessonIcon type={l.lesson_type} className="h-3.5 w-3.5" />
                </span>
                <Link href={`/admin/courses/${courseId}/lessons/${l.id}`} className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink hover:text-deep">{l.title}</span>
                  <span className="text-xs text-muted">
                    {LESSON_TYPE_LABEL[l.lesson_type]}
                    {l.duration_minutes ? ` · ${l.duration_minutes} min` : ""}
                    {l.is_preview ? " · Free preview" : ""}
                  </span>
                </Link>
                <div className="flex shrink-0 items-center gap-1">
                  <button className={iconBtn} disabled={busy || (mi === 0 && li === 0)} onClick={() => moveLesson(mi, li, -1)} title="Move up">↑</button>
                  <button
                    className={iconBtn}
                    disabled={busy || (mi === modules.length - 1 && li === m.lessons.length - 1)}
                    onClick={() => moveLesson(mi, li, 1)}
                    title="Move down"
                  >
                    ↓
                  </button>
                  <Link href={`/admin/courses/${courseId}/lessons/${l.id}`} className="rounded-md px-2 py-1 text-xs font-medium text-deep hover:bg-mist">
                    Edit
                  </Link>
                  <button className="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50" disabled={busy} onClick={() => deleteLesson(l.id, l.title)}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <form
            className="grid gap-2 border-t border-line bg-white px-4 py-3 sm:grid-cols-[1fr_12rem_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              void addLesson(m.id);
            }}
          >
            <input
              className="input"
              placeholder="New lesson title"
              value={newLesson[m.id]?.title || ""}
              onChange={(e) =>
                setNewLesson((s) => ({ ...s, [m.id]: { type: s[m.id]?.type || "video", title: e.target.value } }))
              }
            />
            <select
              className="select"
              value={newLesson[m.id]?.type || "video"}
              onChange={(e) =>
                setNewLesson((s) => ({ ...s, [m.id]: { title: s[m.id]?.title || "", type: e.target.value as LessonType } }))
              }
            >
              <option value="video">Video (recorded)</option>
              <option value="text">Reading (text)</option>
              <option value="quiz">Quiz</option>
              <option value="assignment">Assignment / task</option>
            </select>
            <button className="btn-primary whitespace-nowrap" disabled={busy || !newLesson[m.id]?.title?.trim()}>
              + Add lesson
            </button>
          </form>
        </div>
      ))}

      <form onSubmit={addModule} className="card flex flex-col gap-2 p-4 sm:flex-row">
        <input className="input flex-1" placeholder="New module title, e.g. Introduction" value={newModule} onChange={(e) => setNewModule(e.target.value)} />
        <button className="btn-outline whitespace-nowrap" disabled={busy || !newModule.trim()}>
          + Add module
        </button>
      </form>
    </div>
  );
}
