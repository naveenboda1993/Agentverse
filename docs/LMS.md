# AgentVerse Academy (LMS)

Free online courses with learner accounts, recorded video lessons, readings, quizzes,
assignments reviewed by your team, downloadable resources and verifiable certificates.
"Courses" appears in the main menu right after "Blog".

## Install on an existing site

1. Deploy the new code and rebuild.
2. Open `/setup` (as admin) → **Run all pending**. This applies `database/lms_schema.sql`
   (10 new tables, nothing existing is touched) and `database/lms_seed.sql` (one sample
   course, created as **Draft**).
3. Admin → **Academy (LMS) → Courses**: edit the sample course or create your own, then set
   it to **Published**.

## Public pages

| Route | What it is |
|---|---|
| `/courses` | Course catalogue (filters by topic and level) |
| `/courses/<slug>` | Course page: outcomes, curriculum, instructor, **Enroll for free** |
| `/courses/<slug>/learn` | Resumes where the learner left off |
| `/courses/<slug>/learn/<lessonId>` | Lesson player with curriculum sidebar and progress |
| `/register`, `/login` | Learner accounts (separate from CMS users) |
| `/dashboard` | "My Learning": courses in progress, completed, certificates |
| `/certificates/<code>` | Public certificate verification page, printable to PDF |

Lessons marked **Free preview** are open to everyone; everything else needs a free account
and enrollment. CMS users can open any lesson (even in draft courses) to preview it.

## Lesson types

| Type | Learner experience | Completes when |
|---|---|---|
| Video | Embedded player + notes | Learner clicks **Mark complete** |
| Reading | Rich-text article | Learner clicks **Mark complete** |
| Quiz | Multiple choice, graded on the server, retry any time | Score ≥ pass mark (default 70%) |
| Assignment | Text answer, link and/or file (PDF/Office/ZIP/image ≤ 10 MB) | An admin **approves** it |

When every lesson is complete the course is marked complete and, if enabled for the course,
a certificate code (e.g. `AV-7K3M-Q9TX-2B8D`) is issued.

## Videos

Paste a link per lesson — nothing is uploaded to your server:

- **YouTube** — upload as *Unlisted*; any watch/share/shorts link works.
- **Vimeo** — private video with embedding allowed on your domain.
- **Bunny Stream** — `https://iframe.mediadelivery.net/embed/<library>/<video>` (best if you
  want token-protected, non-shareable video).

Only these hosts are accepted and allowed by the Content-Security-Policy (`frame-src` in
`next.config.mjs`). Note that unlisted YouTube links can be shared by anyone who sees them.

## Admin

- **Courses** → a course has two tabs: **Curriculum** (add/rename/reorder modules, add lessons,
  move lessons with ↑/↓ — also across modules) and **Course details** (title, thumbnail,
  outcomes, description, instructor, SEO, featured, certificate on/off, publish).
- **Lesson editor** → type, module, video link with live preview, duration, notes/brief,
  free-preview flag, quiz questions (options, correct answer, explanation, pass mark), and
  downloadable resources (files up to 25 MB, or links).
- **Submissions** → review assignments: read the answer, open the link/file, write feedback,
  **Approve** or **Request changes** (feedback required).
- **Students** → search learners, see enrollments/completions, disable an account or set a
  new password (there is no email-based password reset yet).

Roles: admin/editor/author can build courses; only admin/editor can delete courses, review
submissions and manage students.

## Data & files

Tables: `students`, `courses`, `course_modules`, `course_lessons`, `lesson_resources`,
`quiz_questions`, `course_enrollments`, `lesson_progress`, `quiz_attempts`,
`assignment_submissions`.

Files are stored under `UPLOAD_DIR`: `lms/` (lesson resources, served only to enrolled
learners) and `submissions/` (assignment files, visible only to the learner and admins).
Deleting a lesson or course deletes its files.

## Security notes

- Learner sessions use a separate `av_student` cookie (JWT with audience `student`, 30 days,
  `STUDENT_SESSION_DAYS`); they can never be used as CMS sessions.
- Quiz answers never reach the browser before submission; grading happens on the server.
- Sign-up, login, enroll, quiz and assignment endpoints are rate-limited and same-origin only.

## Not included yet (possible next steps)

Paid courses (Razorpay), email notifications and password reset (needs SMTP), drip
scheduling, discussion/Q&A per lesson, and per-video watch-time tracking.
