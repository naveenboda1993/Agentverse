import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { execute } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getStudent } from "@/lib/student-auth";
import {
  getCourseBySlug,
  getCourseOutline,
  getLesson,
  getLessonResources,
  getEnrollment,
  getCompletedLessonIds,
  getPublicQuizQuestions,
  getBestQuizAttempt,
  getSubmission,
  flattenOutline,
  percent,
} from "@/lib/lms/queries";
import { LESSON_TYPE_LABEL } from "@/lib/lms/types";
import { toEmbedUrl } from "@/lib/lms/video";
import { formatBytes } from "@/lib/lms/format";
import { Markdown } from "@/components/Markdown";
import { LessonIcon, CheckIcon } from "@/components/lms/LessonIcon";
import { MarkCompleteButton } from "@/components/lms/MarkCompleteButton";
import { QuizPlayer } from "@/components/lms/QuizPlayer";
import { AssignmentPanel } from "@/components/lms/AssignmentPanel";
import { EnrollButton } from "@/components/lms/EnrollButton";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string; lessonId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lessonId } = await params;
  const course = await getCourseBySlug(slug);
  const lesson = course ? await getLesson(course.id, Number(lessonId)) : null;
  return {
    title: lesson && course ? `${lesson.title} · ${course.title}` : "Lesson",
    robots: { index: false, follow: false },
  };
}

export default async function LessonPage({ params }: Props) {
  const { slug, lessonId } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();
  const id = Number(lessonId);
  const lesson = Number.isInteger(id) ? await getLesson(course.id, id) : null;
  if (!lesson) notFound();

  const admin = await getSessionUser();
  if (course.status !== "published" && !admin) notFound();

  const student = await getStudent();
  const enrollment = student && course.status === "published" ? await getEnrollment(student.id, course.id) : null;
  const isPreview = !!lesson.is_preview;

  if (!enrollment && !admin && !isPreview) {
    if (!student) redirect(`/login?next=${encodeURIComponent(`/courses/${slug}/learn/${lesson.id}`)}`);
    redirect(`/courses/${slug}`);
  }

  // Remember where the learner is, for "Continue learning".
  if (enrollment && enrollment.last_lesson_id !== lesson.id) {
    await execute("UPDATE course_enrollments SET last_lesson_id = ? WHERE id = ?", [lesson.id, enrollment.id]);
  }

  const outline = await getCourseOutline(course.id);
  const flat = flattenOutline(outline);
  const index = flat.findIndex((l) => l.id === lesson.id);
  const prev = index > 0 ? flat[index - 1] : null;
  const next = index >= 0 && index < flat.length - 1 ? flat[index + 1] : null;
  const canOpen = (l: { is_preview: number }) => !!enrollment || !!admin || !!l.is_preview;
  const nextHref = next && canOpen(next) ? `/courses/${slug}/learn/${next.id}` : null;

  const completed = enrollment && student ? await getCompletedLessonIds(student.id, course.id) : new Set<number>();
  const progress = percent(completed.size, flat.length);
  const isDone = completed.has(lesson.id);
  const resources = await getLessonResources(lesson.id);
  const embed = lesson.lesson_type === "video" ? toEmbedUrl(lesson.video_url) : null;

  const quiz =
    lesson.lesson_type === "quiz"
      ? {
          questions: await getPublicQuizQuestions(lesson.id),
          best: student && enrollment ? await getBestQuizAttempt(student.id, lesson.id) : null,
        }
      : null;
  const submission =
    lesson.lesson_type === "assignment" && student && enrollment ? await getSubmission(student.id, lesson.id) : null;

  const enrollCta = !enrollment && !admin && (
    <div className="rounded-2xl border border-azure/40 bg-mist p-6">
      <p className="font-semibold text-ink">You&apos;re watching a free preview</p>
      <p className="mt-1 text-sm text-muted">Enroll for free to unlock every lesson, track progress, take quizzes and earn a certificate.</p>
      <div className="mt-4">
        <EnrollButton courseId={course.id} slug={course.slug} signedIn={!!student} />
      </div>
    </div>
  );

  const sidebarList = (
      <nav className="pb-6">
        {outline.map((m, mi) => (
          <div key={m.id}>
            <p className="px-5 pb-2 pt-5 text-[11px] font-semibold uppercase tracking-widest text-muted">
              {mi + 1}. {m.title}
            </p>
            <ul>
              {m.lessons.map((l) => {
                const active = l.id === lesson.id;
                const done = completed.has(l.id);
                const open = canOpen(l);
                const inner = (
                  <>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        done ? "bg-green-100 text-green-700" : active ? "bg-deep text-white" : "bg-mist text-deep"
                      }`}
                    >
                      {done ? <CheckIcon className="h-3 w-3" /> : <LessonIcon type={l.lesson_type} className="h-3 w-3" />}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{l.title}</span>
                    {!open && <span className="text-xs">🔒</span>}
                  </>
                );
                const cls = `flex items-center gap-3 px-5 py-2.5 text-sm ${
                  active ? "bg-mist font-semibold text-deep" : "text-ink"
                }`;
                return (
                  <li key={l.id}>
                    {open ? (
                      <Link href={`/courses/${slug}/learn/${l.id}`} className={`${cls} hover:bg-mist`}>
                        {inner}
                      </Link>
                    ) : (
                      <div className={`${cls} opacity-60`}>{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
  );

  return (
    <div className="bg-mist pt-16 lg:pt-[72px]">
      {admin && !enrollment && (
        <div className="bg-amber-100 py-2 text-center text-sm font-medium text-amber-800">
          Admin preview{course.status !== "published" ? " (draft course)" : ""} — progress is not recorded.
        </div>
      )}
      <div className="mx-auto grid max-w-[1400px] lg:grid-cols-[320px_1fr]">
        {/* Curriculum sidebar */}
        <aside className="border-b border-line bg-white lg:sticky lg:top-[72px] lg:h-[calc(100vh-72px)] lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <div className="border-b border-line p-5">
            <Link href={`/courses/${slug}`} className="text-xs font-semibold uppercase tracking-wider text-azure hover:text-deep">
              ← Course overview
            </Link>
            <p className="mt-2 font-semibold leading-snug text-ink">{course.title}</p>
            {enrollment && (
              <div className="mt-3">
                <div className="h-2 overflow-hidden rounded-full bg-mist">
                  <div className="h-full rounded-full bg-deep" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-muted">
                  {completed.size}/{flat.length} lessons · {progress}%
                </p>
              </div>
            )}
          </div>
          <details className="group lg:hidden">
            <summary className="cursor-pointer list-none px-5 py-3 text-sm font-semibold text-deep">
              Course content <span className="inline-block transition-transform group-open:rotate-180">▾</span>
            </summary>
            {sidebarList}
          </details>
          <div className="hidden lg:block">
            {sidebarList}
          </div>
        </aside>

        {/* Lesson */}
        <main className="min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
          <div className="mx-auto max-w-4xl">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-azure">
              <LessonIcon type={lesson.lesson_type} className="h-3.5 w-3.5" />
              {LESSON_TYPE_LABEL[lesson.lesson_type]}
              {lesson.duration_minutes ? ` · ${lesson.duration_minutes} min` : ""}
            </p>
            <h1 className="mt-2 text-2xl font-bold text-ink sm:text-3xl">{lesson.title}</h1>

            {lesson.lesson_type === "video" && (
              <div className="mt-6 overflow-hidden rounded-2xl bg-dark shadow-lg">
                {embed ? (
                  <div className="relative aspect-video">
                    <iframe
                      src={embed}
                      title={lesson.title}
                      className="absolute inset-0 h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-video items-center justify-center p-8 text-center text-white/70">
                    The video for this lesson is coming soon.
                  </div>
                )}
              </div>
            )}

            {lesson.content && (
              <div className="mt-8 rounded-2xl border border-line bg-white p-6 sm:p-8">
                <Markdown>{lesson.content}</Markdown>
              </div>
            )}

            {quiz && (
              <div className="mt-8">
                <QuizPlayer
                  lessonId={lesson.id}
                  questions={quiz.questions}
                  passScore={lesson.pass_score}
                  best={quiz.best}
                  canSubmit={!!enrollment}
                  nextHref={nextHref}
                />
              </div>
            )}

            {lesson.lesson_type === "assignment" && (
              <div className="mt-8">
                <AssignmentPanel
                  lessonId={lesson.id}
                  canSubmit={!!enrollment}
                  submission={
                    submission
                      ? {
                          id: submission.id,
                          status: submission.status,
                          answer_text: submission.answer_text,
                          link_url: submission.link_url,
                          original_file_name: submission.original_file_name,
                          has_file: !!submission.file_name,
                          feedback: submission.feedback,
                          submitted_at: new Date(submission.submitted_at).toISOString(),
                        }
                      : null
                  }
                />
              </div>
            )}

            {resources.length > 0 && (
              <div className="mt-8 rounded-2xl border border-line bg-white p-6">
                <h2 className="text-lg font-semibold text-ink">Resources</h2>
                <ul className="mt-3 divide-y divide-line">
                  {resources.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-4 py-3">
                      <span className="min-w-0 truncate text-sm font-medium text-ink">{r.title}</span>
                      <a
                        href={`/api/lms/resources/${r.id}`}
                        className="shrink-0 text-sm font-semibold text-deep hover:underline"
                        {...(r.external_url ? { target: "_blank", rel: "noreferrer" } : {})}
                      >
                        {r.external_url ? "Open ↗" : `Download${r.size_bytes ? ` · ${formatBytes(r.size_bytes)}` : ""}`}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {enrollCta && <div className="mt-8">{enrollCta}</div>}

            <div className="mt-10 flex flex-col-reverse gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                {prev && canOpen(prev) && (
                  <Link href={`/courses/${slug}/learn/${prev.id}`} className="text-sm font-semibold text-deep hover:underline">
                    ← {prev.title}
                  </Link>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {enrollment && (lesson.lesson_type === "video" || lesson.lesson_type === "text") && (
                  <MarkCompleteButton lessonId={lesson.id} completed={isDone} nextHref={nextHref} />
                )}
                {enrollment && isDone && (lesson.lesson_type === "quiz" || lesson.lesson_type === "assignment") && (
                  <span className="inline-flex items-center gap-2 rounded-lg bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-700">
                    <CheckIcon /> Completed
                  </span>
                )}
                {nextHref && (isDone || !enrollment || lesson.lesson_type === "quiz" || lesson.lesson_type === "assignment") && (
                  <Link href={nextHref} className="btn-outline">
                    Next: {next!.title} →
                  </Link>
                )}
                {!next && enrollment?.certificate_code && (
                  <Link href={`/certificates/${enrollment.certificate_code}`} className="btn-primary">
                    View certificate
                  </Link>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
