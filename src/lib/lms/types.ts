export type LessonType = "video" | "text" | "quiz" | "assignment";
export type CourseLevel = "beginner" | "intermediate" | "advanced";

export type Course = {
  id: number;
  title: string;
  slug: string;
  subtitle: string | null;
  description: string | null;
  what_you_learn: string | null;
  thumbnail_url: string | null;
  category: string | null;
  level: CourseLevel;
  duration_label: string | null;
  instructor_name: string | null;
  instructor_bio: string | null;
  status: "draft" | "published";
  is_featured: number;
  certificate_enabled: number;
  sort_order: number;
  seo_title: string | null;
  meta_description: string | null;
  created_at: Date;
  updated_at: Date;
};

/** Course card data for listings. */
export type CourseSummary = Pick<
  Course,
  | "id"
  | "title"
  | "slug"
  | "subtitle"
  | "thumbnail_url"
  | "category"
  | "level"
  | "duration_label"
  | "instructor_name"
  | "is_featured"
> & { lesson_count: number; total_minutes: number };

/** Lesson as shown in a curriculum outline (no content). */
export type OutlineLesson = {
  id: number;
  module_id: number;
  title: string;
  lesson_type: LessonType;
  duration_minutes: number | null;
  is_preview: number;
  sort_order: number;
};

export type OutlineModule = {
  id: number;
  title: string;
  description: string | null;
  sort_order: number;
  lessons: OutlineLesson[];
};

export type Lesson = OutlineLesson & {
  course_id: number;
  video_url: string | null;
  content: string | null;
  pass_score: number;
};

export type LessonResource = {
  id: number;
  lesson_id: number;
  title: string;
  file_name: string | null;
  external_url: string | null;
  size_bytes: number | null;
  sort_order: number;
};

/** Quiz question as sent to learners — never includes the answer. */
export type PublicQuizQuestion = {
  id: number;
  question: string;
  options: string[];
};

export type QuizQuestion = PublicQuizQuestion & {
  correct_index: number;
  explanation: string | null;
  sort_order: number;
};

export type Enrollment = {
  id: number;
  student_id: number;
  course_id: number;
  enrolled_at: Date;
  last_lesson_id: number | null;
  completed_at: Date | null;
  certificate_code: string | null;
};

export type Submission = {
  id: number;
  student_id: number;
  lesson_id: number;
  course_id: number;
  answer_text: string | null;
  link_url: string | null;
  file_name: string | null;
  original_file_name: string | null;
  status: "submitted" | "approved" | "needs_revision";
  feedback: string | null;
  reviewed_at: Date | null;
  submitted_at: Date;
  updated_at: Date;
};

export const LESSON_TYPE_LABEL: Record<LessonType, string> = {
  video: "Video",
  text: "Reading",
  quiz: "Quiz",
  assignment: "Assignment",
};

export const LEVEL_LABEL: Record<CourseLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};
