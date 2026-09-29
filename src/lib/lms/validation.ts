import { z } from "zod";

export const studentRegisterSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Please enter a valid email").max(190),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  consent: z.literal(true, { message: "Please accept the terms and privacy policy" }),
});

export const studentLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(190),
  password: z.string().min(1).max(200),
});

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

export const courseSchema = z.object({
  title: z.string().trim().min(3).max(190),
  slug: optionalText(200),
  subtitle: optionalText(300),
  description: z.string().max(200_000).optional().or(z.literal("")),
  what_you_learn: optionalText(5000),
  thumbnail_url: optionalText(500),
  category: optionalText(100),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  duration_label: optionalText(60),
  instructor_name: optionalText(120),
  instructor_bio: optionalText(3000),
  status: z.enum(["draft", "published"]),
  is_featured: z.coerce.boolean().optional(),
  certificate_enabled: z.coerce.boolean().optional(),
  sort_order: z.coerce.number().int().optional(),
  seo_title: optionalText(190),
  meta_description: optionalText(320),
});

export const moduleSchema = z.object({
  title: z.string().trim().min(1).max(190),
  description: optionalText(2000),
});

export const newLessonSchema = z.object({
  module_id: z.coerce.number().int().positive(),
  title: z.string().trim().min(1).max(190),
  lesson_type: z.enum(["video", "text", "quiz", "assignment"]),
});

export const quizQuestionInput = z.object({
  question: z.string().trim().min(1).max(2000),
  options: z.array(z.string().trim().min(1).max(500)).min(2).max(8),
  correct_index: z.coerce.number().int().min(0),
  explanation: optionalText(2000),
});

export const lessonSchema = z.object({
  module_id: z.coerce.number().int().positive(),
  title: z.string().trim().min(1).max(190),
  lesson_type: z.enum(["video", "text", "quiz", "assignment"]),
  video_url: optionalText(500),
  duration_minutes: z.coerce.number().int().min(0).max(10000).optional().nullable(),
  content: z.string().max(500_000).optional().or(z.literal("")),
  is_preview: z.coerce.boolean().optional(),
  pass_score: z.coerce.number().int().min(1).max(100).optional(),
  questions: z.array(quizQuestionInput).max(100).optional(),
});

export const reorderSchema = z.object({
  modules: z
    .array(z.object({ id: z.number().int().positive(), lessons: z.array(z.number().int().positive()) }))
    .max(500),
});
