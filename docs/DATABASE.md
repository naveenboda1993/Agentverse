# Database

MySQL / MariaDB, database name `agentverse`, `utf8mb4` charset. Managed with `database/schema.sql` and `database/seed.sql`.

- **Schema** drops and recreates every table (run it first on a fresh DB).
- **Seed** inserts demo content: 3 posts, 8 services, 6 industries, 8 FAQs, 3 educational articles, 2 case studies, 3 jobs, 1 admin user. Run it after the schema.
- **Deploying**: the recommended path is the **`/setup`** route (see [DEPLOYMENT.md](DEPLOYMENT.md)) — it applies both files idempotently and tracks every applied file in the `schema_migrations` table, so future SQL files dropped into `database/` are applied automatically on the next setup run. Shared-hosting users can also import the two files manually through phpMyAdmin.

## Tables

### Auth & users

| Table | Purpose |
|---|---|
| `roles` | `admin`, `editor`, `author`, `viewer` |
| `permissions` | Reserved for granular permission flags |
| `users` | CMS accounts: `name`, `email`, `password_hash` (bcrypt), `is_active`, `last_login_at`. Foreign key → `roles` |

### Content

| Table | Purpose | Used by |
|---|---|---|
| `pages` | Custom CMS pages (title, slug, markdown body, status, SEO) | `/pages/[slug]`, admin Pages module |
| `page_sections` | Ordered sections of a page | reserved (unused) |
| `post_categories` | Blog categories | `/blog`, admin post form |
| `post_tags` | Blog tags (unique by slug) | `/blog`, admin post form |
| `posts` | Blog articles: title, slug, excerpt, markdown `content`, `featured_image`, `status` (`draft`/`published`/`scheduled`), `is_featured`, `published_at`, `reading_time` | `/blog`, `/blog/[slug]`, homepage |
| `post_tag_relations` | Many-to-many posts ↔ tags | tag filters, related posts |
| `educational_articles` | Learning-hub articles (`category`, markdown `content`) | `/learn/*`, admin Learning Hub |
| `case_studies` | Structured case studies (challenge/solution/technology/architecture/implementation/results/lessons) | `/case-studies`, admin Case Studies module |
| `faqs` | FAQ items (`question`, `answer`, `category`, `order_index`, `is_published`) | `/faq`, industry pages |
| `media` | Uploaded files metadata (`path`, `url`, `mime_type`, `size_bytes`, `alt_text`) | Admin media library |

### Sales & services

| Table | Purpose | Used by |
|---|---|---|
| `services` | The 8 service offerings (`short_description`, markdown `description`, `icon`, `sort_order`, `status`) | `/services`, `/services/[slug]`, homepage |
| `industries` | The 6 industry pages | `/industries`, `/industries/[slug]` |
| `contact_submissions` | Contact-form leads (`name`, `email`, `company`, `service`, `message`, `status` = `new`/`contacted`/`in_progress`/`converted`/`closed`) | `/admin/leads` |
| `newsletter_subscribers` | Newsletter signups (`email`, `is_active`) | `/admin` stats |

### Careers

| Table | Purpose | Used by |
|---|---|---|
| `career_jobs` | Job listings (title, department, location, employment_type, experience, skills, markdown description/responsibilities/requirements, deadline, `is_active`) | `/careers`, `/admin/careers` |
| `career_applications` | Resumes (`job_id`, name, email, `resume_path`, `status` = `new`/`reviewing`/`interviewing`/`offered`/`rejected`) | `/admin/applications` |

### SEO & ops

| Table | Purpose |
|---|---|
| `seo_metadata` | Overrides for `seo_title` / `meta_description` per entity (`entity_type` + `entity_id`) |
| `redirects` | Old URL → new URL redirects (source/destination/status; 301→308, 302→307) |
| `audit_logs` | Every admin mutation: `user_id`, `action`, `entity_type`, `entity_id`, `old_value`/`new_value` (JSON), IP, UA |
| `settings` | Key/value site settings edited in `/admin/settings` |
| `content_calendar` | Planned content (title, keyword, type, author, status, SEO score, AEO/GEO notes) |
| `schema_migrations` | Files applied by the `/setup` route (`file_name`, `checksum`, `applied_at`) — created by the setup tool, not by `schema.sql` |

## Key relationships

```
roles 1─N users
users 1─N posts (author)          users 1─N audit_logs
post_categories 1─N posts
posts N─M post_tags  via post_tag_relations
career_jobs 1─N career_applications
seo_metadata (entity_type, entity_id) → services / industries / posts / pages
```

## Useful queries

```sql
-- Everything published, newest first (matches the blog page)
SELECT * FROM posts WHERE status='published' AND published_at IS NOT NULL
ORDER BY published_at DESC;

-- New leads awaiting follow-up
SELECT * FROM contact_submissions WHERE status='new' ORDER BY created_at DESC;

-- Posts in a category
SELECT p.* FROM posts p JOIN post_categories c ON c.id = p.category_id
WHERE c.slug='ai-agents' AND p.status='published';

-- Recent admin activity
SELECT a.action, u.name, a.created_at FROM audit_logs a
JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 50;
```

## Notes

- `status` column values are plain strings; keep them lowercase (`draft`, `published`, `scheduled`).
- Dates are stored as `DATETIME` and returned as JS `Date` objects by `mysql2` (pool config uses `dateStrings: false`).
- `is_active` / `is_published` / `is_featured` are `TINYINT(1)`; booleans are converted in the TypeScript layer.
