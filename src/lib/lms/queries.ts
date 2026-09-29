import crypto from "crypto";
import { query, queryOne, execute } from "@/lib/db";
import { cached } from "@/lib/content-cache";
export { formatMinutes, percent } from "./format";
import type {
  Course,
  CourseSummary,
  Enrollment,
  Lesson,
  LessonResource,
  OutlineLesson,
  OutlineModule,
  PublicQuizQuestion,
  QuizQuestion,
  Submission,
} from "./types";

// ---------------------------------------------------------------------------
// Public catalogue (cached; cleared automatically when admins edit courses)
// ---------------------------------------------------------------------------

async function getPublishedCoursesUncached(): Promise<CourseSummary[]> {
  return query<CourseSummary>(
    `SELECT c.id, c.title, c.slug, c.subtitle, c.thumbnail_url, c.category, c.level,
            c.duration_label, c.instructor_name, c.is_featured,
            COUNT(l.id) AS lesson_count, COALESCE(SUM(l.duration_minutes), 0) AS total_minutes
     FROM courses c
     LEFT JOIN course_lessons l ON l.course_id = c.id
     WHERE c.status = 'published'
     GROUP BY c.id
     ORDER BY c.is_featured DESC, c.sort_order ASC, c.id DESC`
  ).then((rows) =>
    rows.map((r) => ({ ...r, lesson_count: Number(r.lesson_count), total_minutes: Number(r.total_minutes) }))
  );
}

async function getCourseBySlugUncached(slug: string): Promise<Course | null> {
  return queryOne<Course>("SELECT * FROM courses WHERE slug = ?", [slug]);
}

async function getCourseOutlineUncached(courseId: number): Promise<OutlineModule[]> {
  const modules = await query<Omit<OutlineModule, "lessons">>(
    "SELECT id, title, description, sort_order FROM course_modules WHERE course_id = ? ORDER BY sort_order, id",
    [courseId]
  );
  const lessons = await query<OutlineLesson>(
    `SELECT id, module_id, title, lesson_type, duration_minutes, is_preview, sort_order
     FROM course_lessons WHERE course_id = ? ORDER BY sort_order, id`,
    [courseId]
  );
  return modules.map((m) => ({ ...m, lessons: lessons.filter((l) => l.module_id === m.id) }));
}

export const getPublishedCourses = cached("lms.published", getPublishedCoursesUncached);
export const getCourseBySlug = cached("lms.course", getCourseBySlugUncached);
export const getCourseOutline = cached("lms.outline", getCourseOutlineUncached);

/** Lessons in play order (module order, then lesson order). */
export function flattenOutline(outline: OutlineModule[]): OutlineLesson[] {
  return outline.flatMap((m) => m.lessons);
}

export function outlineStats(outline: OutlineModule[]) {
  const lessons = flattenOutline(outline);
  return {
    lessons: lessons.length,
    minutes: lessons.reduce((sum, l) => sum + (l.duration_minutes || 0), 0),
    videos: lessons.filter((l) => l.lesson_type === "video").length,
    quizzes: lessons.filter((l) => l.lesson_type === "quiz").length,
    assignments: lessons.filter((l) => l.lesson_type === "assignment").length,
  };
}

// ---------------------------------------------------------------------------
// Lessons
// ---------------------------------------------------------------------------

export async function getLesson(courseId: number, lessonId: number): Promise<Lesson | null> {
  return queryOne<Lesson>(
    `SELECT id, course_id, module_id, title, lesson_type, video_url, duration_minutes, content,
            is_preview, pass_score, sort_order
     FROM course_lessons WHERE id = ? AND course_id = ?`,
    [lessonId, courseId]
  );
}

export async function getLessonResources(lessonId: number): Promise<LessonResource[]> {
  return query<LessonResource>(
    "SELECT * FROM lesson_resources WHERE lesson_id = ? ORDER BY sort_order, id",
    [lessonId]
  );
}

function parseOptions(json: string): string[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export async function getQuizQuestions(lessonId: number): Promise<QuizQuestion[]> {
  const rows = await query<{
    id: number;
    question: string;
    options_json: string;
    correct_index: number;
    explanation: string | null;
    sort_order: number;
  }>("SELECT * FROM quiz_questions WHERE lesson_id = ? ORDER BY sort_order, id", [lessonId]);
  return rows.map((r) => ({
    id: r.id,
    question: r.question,
    options: parseOptions(r.options_json),
    correct_index: r.correct_index,
    explanation: r.explanation,
    sort_order: r.sort_order,
  }));
}

/** Questions without answers/explanations — safe to send to the browser. */
export async function getPublicQuizQuestions(lessonId: number): Promise<PublicQuizQuestion[]> {
  return (await getQuizQuestions(lessonId)).map(({ id, question, options }) => ({ id, question, options }));
}

// ---------------------------------------------------------------------------
// Learner state
// ---------------------------------------------------------------------------

export async function getEnrollment(studentId: number, courseId: number): Promise<Enrollment | null> {
  return queryOne<Enrollment>(
    "SELECT * FROM course_enrollments WHERE student_id = ? AND course_id = ?",
    [studentId, courseId]
  );
}

export async function getCompletedLessonIds(studentId: number, courseId: number): Promise<Set<number>> {
  const rows = await query<{ lesson_id: number }>(
    "SELECT lesson_id FROM lesson_progress WHERE student_id = ? AND course_id = ?",
    [studentId, courseId]
  );
  return new Set(rows.map((r) => r.lesson_id));
}

export async function getSubmission(studentId: number, lessonId: number): Promise<Submission | null> {
  return queryOne<Submission>(
    "SELECT * FROM assignment_submissions WHERE student_id = ? AND lesson_id = ?",
    [studentId, lessonId]
  );
}

export async function getBestQuizAttempt(studentId: number, lessonId: number) {
  return queryOne<{ score: number; passed: number; attempts: number }>(
    `SELECT MAX(score) AS score, MAX(passed) AS passed, COUNT(*) AS attempts
     FROM quiz_attempts WHERE student_id = ? AND lesson_id = ? HAVING COUNT(*) > 0`,
    [studentId, lessonId]
  );
}

function newCertificateCode(): string {
  // e.g. AV-7K3M-Q9TX-2B8D (no ambiguous characters)
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = crypto.randomBytes(12);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `AV-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

/**
 * Records a completed lesson and, when every lesson in the course is done,
 * marks the enrollment complete and issues a certificate code.
 */
export async function completeLesson(
  studentId: number,
  courseId: number,
  lessonId: number
): Promise<{ courseCompleted: boolean; certificateCode: string | null }> {
  await execute(
    "INSERT IGNORE INTO lesson_progress (student_id, lesson_id, course_id) VALUES (?, ?, ?)",
    [studentId, lessonId, courseId]
  );
  return checkCourseCompletion(studentId, courseId);
}

export async function checkCourseCompletion(
  studentId: number,
  courseId: number
): Promise<{ courseCompleted: boolean; certificateCode: string | null }> {
  const counts = await queryOne<{ total: number; done: number }>(
    `SELECT (SELECT COUNT(*) FROM course_lessons WHERE course_id = ?) AS total,
            (SELECT COUNT(*) FROM lesson_progress p
               JOIN course_lessons l ON l.id = p.lesson_id
              WHERE p.student_id = ? AND l.course_id = ?) AS done`,
    [courseId, studentId, courseId]
  );
  const total = Number(counts?.total || 0);
  const done = Number(counts?.done || 0);
  const enrollment = await getEnrollment(studentId, courseId);
  if (!enrollment) return { courseCompleted: false, certificateCode: null };
  if (enrollment.completed_at) {
    return { courseCompleted: true, certificateCode: enrollment.certificate_code };
  }
  if (total === 0 || done < total) return { courseCompleted: false, certificateCode: null };

  const course = await queryOne<{ certificate_enabled: number }>(
    "SELECT certificate_enabled FROM courses WHERE id = ?",
    [courseId]
  );
  let code: string | null = null;
  if (course?.certificate_enabled) {
    for (let i = 0; i < 5 && !code; i++) {
      const candidate = newCertificateCode();
      const clash = await queryOne("SELECT id FROM course_enrollments WHERE certificate_code = ?", [candidate]);
      if (!clash) code = candidate;
    }
  }
  await execute(
    "UPDATE course_enrollments SET completed_at = NOW(), certificate_code = ? WHERE id = ? AND completed_at IS NULL",
    [code, enrollment.id]
  );
  return { courseCompleted: true, certificateCode: code };
}

export type StudentCourse = CourseSummary & {
  enrolled_at: Date;
  completed_at: Date | null;
  certificate_code: string | null;
  last_lesson_id: number | null;
  done_count: number;
};

export async function getStudentCourses(studentId: number): Promise<StudentCourse[]> {
  const rows = await query<StudentCourse>(
    `SELECT c.id, c.title, c.slug, c.subtitle, c.thumbnail_url, c.category, c.level,
            c.duration_label, c.instructor_name, c.is_featured,
            (SELECT COUNT(*) FROM course_lessons l WHERE l.course_id = c.id) AS lesson_count,
            (SELECT COALESCE(SUM(l.duration_minutes), 0) FROM course_lessons l WHERE l.course_id = c.id) AS total_minutes,
            (SELECT COUNT(*) FROM lesson_progress p JOIN course_lessons l ON l.id = p.lesson_id
              WHERE p.student_id = e.student_id AND l.course_id = c.id) AS done_count,
            e.enrolled_at, e.completed_at, e.certificate_code, e.last_lesson_id
     FROM course_enrollments e
     JOIN courses c ON c.id = e.course_id
     WHERE e.student_id = ?
     ORDER BY e.completed_at IS NOT NULL, e.enrolled_at DESC`,
    [studentId]
  );
  return rows.map((r) => ({
    ...r,
    lesson_count: Number(r.lesson_count),
    total_minutes: Number(r.total_minutes),
    done_count: Number(r.done_count),
  }));
}
