import Link from "next/link";
import type { OutlineModule } from "@/lib/lms/types";
import { LESSON_TYPE_LABEL } from "@/lib/lms/types";
import { LessonIcon, CheckIcon } from "./LessonIcon";

/** Course outline used on the course page (all modules expanded). */
export function Curriculum({
  slug,
  outline,
  completed,
  canOpenAll,
}: {
  slug: string;
  outline: OutlineModule[];
  completed?: Set<number>;
  canOpenAll: boolean;
}) {
  if (outline.length === 0) {
    return <p className="text-sm text-muted">The curriculum is being prepared.</p>;
  }
  return (
    <div className="space-y-4">
      {outline.map((m, mi) => (
        <details key={m.id} open={mi < 3} className="group overflow-hidden rounded-2xl border border-line bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-azure">Module {mi + 1}</p>
              <p className="font-semibold text-ink">{m.title}</p>
            </div>
            <span className="shrink-0 text-xs text-muted">
              {m.lessons.length} lesson{m.lessons.length === 1 ? "" : "s"}
              <span className="ml-2 inline-block transition-transform group-open:rotate-180">▾</span>
            </span>
          </summary>
          <ul className="divide-y divide-line border-t border-line">
            {m.lessons.map((l) => {
              const done = completed?.has(l.id);
              const open = canOpenAll || l.is_preview;
              const row = (
                <>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      done ? "bg-green-100 text-green-700" : "bg-mist text-deep"
                    }`}
                  >
                    {done ? <CheckIcon className="h-3.5 w-3.5" /> : <LessonIcon type={l.lesson_type} className="h-3.5 w-3.5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{l.title}</span>
                    <span className="text-xs text-muted">
                      {LESSON_TYPE_LABEL[l.lesson_type]}
                      {l.duration_minutes ? ` · ${l.duration_minutes} min` : ""}
                    </span>
                  </span>
                  {l.is_preview && !canOpenAll ? (
                    <span className="shrink-0 rounded-full bg-azure/10 px-2.5 py-0.5 text-xs font-semibold text-deep">
                      Preview
                    </span>
                  ) : !open ? (
                    <span className="shrink-0 text-xs text-muted" aria-label="Locked">🔒</span>
                  ) : null}
                </>
              );
              return (
                <li key={l.id}>
                  {open ? (
                    <Link href={`/courses/${slug}/learn/${l.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-mist">
                      {row}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 px-5 py-3">{row}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </div>
  );
}
