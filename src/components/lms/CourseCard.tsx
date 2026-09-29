import Link from "next/link";
import Image from "next/image";
import type { CourseSummary } from "@/lib/lms/types";
import { LEVEL_LABEL } from "@/lib/lms/types";
import { formatMinutes } from "@/lib/lms/format";

export function CourseThumb({ src, title, className = "" }: { src: string | null; title: string; className?: string }) {
  return (
    <div className={`relative aspect-video overflow-hidden bg-gradient-to-br from-deep to-dark ${className}`}>
      {src ? (
        <Image src={src} alt={title} fill unoptimized className="object-cover" sizes="(max-width: 768px) 100vw, 33vw" />
      ) : (
        <div className="grid-bg absolute inset-0 flex items-center justify-center p-6 opacity-90">
          <span className="text-center font-display text-lg font-semibold leading-snug text-white">{title}</span>
        </div>
      )}
    </div>
  );
}

export function CourseCard({
  course,
  href,
  progress,
  footer,
}: {
  course: CourseSummary;
  href?: string;
  progress?: number;
  footer?: React.ReactNode;
}) {
  const minutes = formatMinutes(course.total_minutes);
  return (
    <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-300 hover:-translate-y-1 hover:border-azure hover:shadow-lg">
      <Link href={href || `/courses/${course.slug}`} className="flex flex-1 flex-col">
        <CourseThumb src={course.thumbnail_url} title={course.title} />
        <div className="flex flex-1 flex-col p-6">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
            {course.category && (
              <span className="rounded-full bg-mist px-3 py-1 font-semibold text-deep">{course.category}</span>
            )}
            <span className="rounded-full border border-line px-3 py-1 text-muted">{LEVEL_LABEL[course.level]}</span>
          </div>
          <h3 className="text-lg font-semibold leading-snug text-ink group-hover:text-deep">{course.title}</h3>
          {course.subtitle && <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{course.subtitle}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span>{course.lesson_count} lessons</span>
            {(course.duration_label || minutes) && (
              <>
                <span>·</span>
                <span>{course.duration_label || minutes}</span>
              </>
            )}
            <span>·</span>
            <span className="font-semibold text-green-700">Free</span>
          </div>
          {progress !== undefined && (
            <div className="mt-4">
              <div className="h-2 overflow-hidden rounded-full bg-mist">
                <div className="h-full rounded-full bg-deep" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-1.5 text-xs font-medium text-muted">{progress}% complete</p>
            </div>
          )}
        </div>
      </Link>
      {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
    </div>
  );
}
