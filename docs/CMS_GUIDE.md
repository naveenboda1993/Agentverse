# CMS user guide

The admin panel lives at **`/admin`**. Everything the site displays that lives in MySQL is editable there. All lists are server-rendered; forms save through the admin API, so changes are live immediately.

## Signing in

1. Visit `https://<your-domain>/admin/login`.
2. Use your CMS email + password.
3. After 5 failed attempts per minute the IP is temporarily blocked (rate limiter).

Roles:

- **admin** — everything, including users + audit log.
- **editor** — all content management.
- **author** — content editing only (cannot manage users).
- **viewer** — read-only dashboards.

## Dashboard (`/admin`)

Overview cards: total/published posts, new & total leads, applications, subscribers. Below: the latest leads and recent posts. The **"New post"** button jumps straight to the blog editor.

## Blog

**Create / edit** — `/admin/blog/new` or `/admin/blog/[id]`:

1. **Title** — shown in `<title>` and page heading.
2. **Content** — Markdown. The **Live preview** panel at the bottom renders it.
3. **Slug** — auto-generated from the title on new posts; used for the URL (`/blog/<slug>`). Keep it lowercase, hyphens, unique.
4. **Status**
   - `Draft` — saved but hidden from the site.
   - `Published` — becomes live immediately; `published_at` is set on first publish.
   - `Scheduled` — reserved for future auto-publish.
5. **Category** — from `post_categories`.
6. **Tags** — comma separated; new tags are created automatically.
7. **Featured image** — paste a URL, typically copied from the Media Library.
8. **SEO title / Meta description** — fall back to title/excerpt if empty.

**List** — `/admin/blog` shows every post with status and author. **View** opens the live page in a new tab. **Delete** asks for confirmation and removes the post and its tag relations.

## Services

`/admin/services` — the "Solutions" pages (`/services`, `/services/[slug]`). **New service / Edit service** fields: title, icon (choose one of the known icon set), short description, Markdown body, sort order, publish status, and SEO title/meta description (used by the public page when set). Changes are live on the public site immediately.

## Industries

`/admin/industries` — the `/industries` and `/industries/[slug]` pages. Same fields as Services (no icon). Published industries appear on the site in `sort_order`.

## Case studies

`/admin/case-studies` — the case-study library shown on `/case-studies`. Each entry has sections (challenge, solution, technology, architecture, implementation, results, lessons) as Markdown, plus client, industry, summary, status, and SEO fields. Publish to make it appear in the listing.

## Learning Hub

`/admin/learn` — educational articles at `/learn/<category>/<slug>`. Create articles with a category, excerpt, Markdown body, and optional SEO title/meta description (used for the public page `<title>` and description when set). Only published articles with a `published_at` are shown.

## Pages

`/admin/pages` — custom CMS pages that render at **`/pages/<slug>`**. Write the body in Markdown, pick the status, and set optional SEO title/meta description. The main site pages (Home, About, Services, etc.) are engineered React pages; the Pages module is for additional/arbitrary pages.

## Content calendar

`/admin/content-calendar` — an editorial calendar for planning content: title, target keyword, content type, category, assigned author, publish date, status (`idea → draft → in_progress → review → scheduled → published`), SEO score (0–100), AEO/GEO tracking, and internal/external link notes. Planning only — it does not auto-publish.

## Redirects

`/admin/redirects` — **301/302 redirects** for moved pages. Sources are matched automatically: old URLs that no longer match a route (e.g. `/old-page`) and stale deep links (e.g. `/blog/old-slug`, `/services/gone`). Add the source path starting with `/`, the destination, and the code. Next.js emits these as 308 (permanent) / 307 (temporary).

## FAQs

`/admin/faqs` — left column lists all FAQs (grouped by `order_index`). The right form adds/edits. **Order** controls sorting; the site groups FAQs by `category` and renders them with an accordion.

## Job listings

`/admin/careers` — table of roles with application counts. **New job / Edit job** use the form with separate fields for description, responsibilities, and requirements (Markdown, one bullet per line with `•` or `-`). Untick **Active** to hide a role without deleting it. Applications for a role appear under **Applications**.

## Applications

`/admin/applications` — resumes submitted via the careers page. Move candidates through `new → reviewing → interviewing → offered / rejected`. **View** expands the cover letter and links to the resume + portfolio.

## Leads

`/admin/leads` — every contact-form submission. Search by name/email/company and filter by status. Change status directly from the dropdown; **View** shows the full message. New leads are highlighted on the dashboard.

## Media library

`/admin/media` — upload images (JPG/PNG/WebP/GIF) or PDFs up to 8 MB. Files are validated by their actual content (magic bytes), not the filename extension. Click **Copy URL** to paste into a post's featured-image field or page copy. **Del** removes the file and its record.

## Settings

`/admin/settings` — site name, tagline, contact email/phone, headquarters, newsletter blurb, footer about text, and GA4/Clarity/Plausible analytics + meta keywords. These are stored in the `settings` table and take precedence at runtime where wired (footer, contact info, analytics). Analytics IDs fall back to the matching `NEXT_PUBLIC_*` env variable when left empty.

## Users (admin only)

`/admin/users` — create users with a role (initial password `changeme123` — tell them to treat it as a temporary password and change it via the DB or a password-reset flow). Toggle **Active/Disabled**; you cannot disable yourself.

## Audit log (admin only)

`/admin/audit` — chronological record of every create/update/delete done through the CMS, including who, what entity, and JSON payloads. Useful for debugging and accountability.

## Database setup

`/setup` (linked from the admin sidebar as **Database Setup**) deploys and maintains the MySQL schema. It shows the connection status, which SQL files are applied, and offers:

- **Run all pending** — applies every `.sql` file in `database/` that hasn't run yet (`schema.sql` + `seed.sql` on a fresh DB; future files are picked up automatically).
- **Run schema / Run seed** — force re-run of either file (idempotent; safe to repeat).
- **Run a query** — execute ad-hoc SQL (e.g. `SELECT * FROM users;`). Shown in development; in production only when `ENABLE_SETUP_QUERY=true`.

Access rules: before the DB is seeded, enter the `SETUP_SECRET` in the page (required in production); once seeded it requires an **admin** login. After seeding, the setup output shows the admin password (from `ADMIN_INITIAL_PASSWORD`, or a generated one — copy it, it is shown once).

If anyone signs in with the public default password `Agentverse@2026`, they are sent to a **Change password** screen and cannot use the CMS until they set a new one. Applied files are tracked in the `schema_migrations` table, so re-running never duplicates work.

## Tips

- Log out when finished (button in the top bar). Sessions last 24 hours by default.
- Deleting is permanent — there is no trash bin. Back up regularly (see [BACKUP.md](BACKUP.md)).
- After publishing content, check the live page — no rebuild or cache clear is needed.

## Academy (courses)

See [LMS.md](LMS.md). In short: **Academy (LMS) → Courses → New course**, save the details,
then on the **Curriculum** tab add modules and lessons (video link, reading, quiz or
assignment). Publish the course when ready. Review learner assignments under
**Submissions**, and manage learner accounts under **Students**.
