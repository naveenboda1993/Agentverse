-- =====================================================================
-- AgentVerse LMS — courses, lessons, quizzes, assignments, certificates
-- Safe to run on an existing database: every table uses IF NOT EXISTS and
-- nothing here is ever dropped (student data is preserved on re-runs).
-- Applied automatically by /setup → "Run all pending".
-- =====================================================================

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- Students (learner accounts — separate from CMS users)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(40) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_students_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Courses
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS courses (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(190) NOT NULL,
  slug VARCHAR(200) NOT NULL,
  subtitle VARCHAR(300) NULL,
  description MEDIUMTEXT NULL,
  what_you_learn TEXT NULL,             -- one outcome per line
  thumbnail_url VARCHAR(500) NULL,
  category VARCHAR(100) NULL,
  level ENUM('beginner','intermediate','advanced') NOT NULL DEFAULT 'beginner',
  duration_label VARCHAR(60) NULL,      -- e.g. "6 hours"
  instructor_name VARCHAR(120) NULL,
  instructor_bio TEXT NULL,
  status ENUM('draft','published') NOT NULL DEFAULT 'draft',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  certificate_enabled TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  seo_title VARCHAR(190) NULL,
  meta_description VARCHAR(320) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_courses_slug (slug),
  KEY idx_courses_status (status, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Modules (sections inside a course)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS course_modules (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id INT UNSIGNED NOT NULL,
  title VARCHAR(190) NOT NULL,
  description TEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_modules_course (course_id, sort_order),
  CONSTRAINT fk_module_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Lessons: video | text | quiz | assignment
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS course_lessons (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id INT UNSIGNED NOT NULL,
  module_id INT UNSIGNED NOT NULL,
  title VARCHAR(190) NOT NULL,
  lesson_type ENUM('video','text','quiz','assignment') NOT NULL DEFAULT 'video',
  video_url VARCHAR(500) NULL,          -- YouTube / Vimeo / Bunny Stream link
  duration_minutes INT UNSIGNED NULL,
  content MEDIUMTEXT NULL,              -- lesson notes / article / assignment brief
  is_preview TINYINT(1) NOT NULL DEFAULT 0,  -- free preview without enrolling
  pass_score TINYINT UNSIGNED NOT NULL DEFAULT 70, -- quiz pass mark (%)
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_lessons_module (module_id, sort_order),
  KEY idx_lessons_course (course_id),
  CONSTRAINT fk_lesson_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
  CONSTRAINT fk_lesson_module FOREIGN KEY (module_id) REFERENCES course_modules (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Downloadable resources attached to lessons
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lesson_resources (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lesson_id INT UNSIGNED NOT NULL,
  title VARCHAR(190) NOT NULL,
  file_name VARCHAR(120) NULL,          -- stored upload (UPLOAD_DIR/lms)
  external_url VARCHAR(500) NULL,       -- or a link (Drive, GitHub…)
  size_bytes INT UNSIGNED NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_resources_lesson (lesson_id),
  CONSTRAINT fk_resource_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Quiz questions (multiple choice, one correct answer)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS quiz_questions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lesson_id INT UNSIGNED NOT NULL,
  question TEXT NOT NULL,
  options_json TEXT NOT NULL,           -- JSON array of strings
  correct_index TINYINT UNSIGNED NOT NULL DEFAULT 0,
  explanation TEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_questions_lesson (lesson_id, sort_order),
  CONSTRAINT fk_question_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Enrollments (+ certificate once the course is completed)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS course_enrollments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  enrolled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_lesson_id INT UNSIGNED NULL,
  completed_at DATETIME NULL,
  certificate_code VARCHAR(40) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_enrollment (student_id, course_id),
  UNIQUE KEY uq_certificate_code (certificate_code),
  KEY idx_enrollments_course (course_id),
  CONSTRAINT fk_enrollment_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE,
  CONSTRAINT fk_enrollment_course FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Lesson completion
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lesson_progress (
  student_id INT UNSIGNED NOT NULL,
  lesson_id INT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, lesson_id),
  KEY idx_progress_course (student_id, course_id),
  CONSTRAINT fk_progress_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE,
  CONSTRAINT fk_progress_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Quiz attempts
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  lesson_id INT UNSIGNED NOT NULL,
  score TINYINT UNSIGNED NOT NULL,      -- percent
  passed TINYINT(1) NOT NULL DEFAULT 0,
  answers_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_attempts_student (student_id, lesson_id),
  CONSTRAINT fk_attempt_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE,
  CONSTRAINT fk_attempt_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Assignment submissions (one per student per lesson; resubmission updates it)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assignment_submissions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  lesson_id INT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  answer_text MEDIUMTEXT NULL,
  link_url VARCHAR(500) NULL,
  file_name VARCHAR(120) NULL,          -- stored upload (UPLOAD_DIR/submissions, private)
  original_file_name VARCHAR(255) NULL,
  status ENUM('submitted','approved','needs_revision') NOT NULL DEFAULT 'submitted',
  feedback TEXT NULL,
  reviewed_by INT UNSIGNED NULL,        -- users.id (no FK: CMS users may be removed)
  reviewed_at DATETIME NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_submission (student_id, lesson_id),
  KEY idx_submissions_status (status, submitted_at),
  CONSTRAINT fk_submission_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE,
  CONSTRAINT fk_submission_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
