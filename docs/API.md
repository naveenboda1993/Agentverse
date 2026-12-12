# API

Route handlers live in `src/app/api/`. All requests are validated with zod, and every DB value is passed as a prepared-statement parameter. Public endpoints are rate-limited per IP.

## Public endpoints

### `POST /api/contact`
Stores a contact-form lead.

Form body (JSON):
```json
{
  "name": "Jane Doe",
  "email": "jane@acme.com",
  "phone": "+1…",            // optional
  "company": "Acme",         // optional
  "service": "AI Agents",    // optional
  "message": "…",
  "budget": "…",             // optional
  "timeline": "…",           // optional
  "consent": true            // must be true
}
```
Responses:
- `200 { success: true, id }` — stored
- `400` — validation failed
- `429` — rate limited

### `GET /api/chat` / `POST /api/chat`
Server-side proxy to the chatbot (OpenRouter when `OPENROUTER_API_KEY` is set, otherwise or on failure n8n). `GET` → `{ configured, online }` (health cached 60 s). `POST { message, history?, sessionId? }` → `{ reply }`. The server adds the system prompt and calls OpenRouter, or forwards to `N8N_CHAT_WEBHOOK_URL` with failover. Rate-limited to 20 messages/min and 200/day per IP; `502` when no provider answers.

### `GET /uploads/media/<file>`
Serves CMS media uploaded at runtime from `UPLOAD_DIR` (falls back to legacy `public/uploads`). `/uploads/resumes/*` always returns 404.

### `POST /api/newsletter`
Subscribes an email (`application/x-www-form-urlencoded` `email=`). `200 { success: true }` on subscribe; duplicate emails are handled idempotently.

### `POST /api/careers/apply`
Submits a job application as `multipart/form-data`:
- `job_id` (number, required)
- `name`, `email` (required), `phone`, `portfolio_url`, `cover_letter`
- `resume` (file, required) — PDF or DOCX, max 5 MB; saved privately to `<UPLOAD_DIR>/resumes/<uuid>.<ext>` and downloadable only via `GET /api/admin/applications/<id>/resume` (admin/editor)

Responses: `200 { success: true, id }`, `400` validation, `404` unknown job, `413` file too large.

## Admin endpoints

All require the session cookie set by `/api/admin/login`. Unauthenticated calls return `401`.

### Auth
| Endpoint | Method | Body | Description |
|---|---|---|---|
| `/api/admin/login` | POST | `{ email, password }` | Verifies bcrypt, sets `av_session` cookie (rate-limited: 5/min/IP) |
| `/api/admin/logout` | POST | — | Clears the session cookie |

### Content management
| Endpoint | Method | Description |
|---|---|---|
| `/api/admin/posts` | GET | List posts (id, title, slug, status, featured, category) |
| `/api/admin/posts` | POST | Create post (`postSchema`); auto-creates tags |
| `/api/admin/posts/[id]` | GET | Full post incl. category + tags |
| `/api/admin/posts/[id]` | PUT | Update post |
| `/api/admin/posts/[id]` | DELETE | Delete post |
| `/api/admin/services` | GET / POST | List / create service |
| `/api/admin/services/[id]` | GET / PUT / DELETE | Read / update / delete service |
| `/api/admin/industries` | GET / POST | List / create industry |
| `/api/admin/industries/[id]` | GET / PUT / DELETE | Read / update / delete industry |
| `/api/admin/learn` | GET / POST | List / create educational article |
| `/api/admin/learn/[id]` | GET / PUT / DELETE | Read / update / delete article |
| `/api/admin/case-studies` | GET / POST | List / create case study |
| `/api/admin/case-studies/[id]` | GET / PUT / DELETE | Read / update / delete case study |
| `/api/admin/pages` | GET / POST | List / create CMS page |
| `/api/admin/pages/[id]` | GET / PUT / DELETE | Read / update / delete page |
| `/api/admin/content-calendar` | GET / POST | List / create calendar entry |
| `/api/admin/content-calendar?id=` | PUT / DELETE | Update / delete calendar entry |
| `/api/admin/redirects` | GET / POST | List / create redirect |
| `/api/admin/redirects?id=` | PUT / DELETE | Update / delete redirect |
| `/api/admin/faqs` | GET / POST | List / create FAQ |
| `/api/admin/faqs?id=` | PUT / DELETE | Update / delete FAQ |
| `/api/admin/jobs` | GET / POST | List (with application counts) / create job |
| `/api/admin/jobs?id=` | PUT / DELETE | Update / delete job |

Services, industries, case studies, learn articles, and pages also accept `seo_title` / `meta_description`, persisted to `seo_metadata`.

### Leads & recruitment
| Endpoint | Method | Description |
|---|---|---|
| `/api/admin/leads` | GET | List (filter `?status=` / `?q=`) |
| `/api/admin/leads?id=&status=` | PUT | Update lead status |
| `/api/admin/leads?id=` | DELETE | Delete lead |
| `/api/admin/applications` | GET | List applications |
| `/api/admin/applications?id=&status=` | PUT | Update application status |
| `/api/admin/applications?id=` | DELETE | Delete application |

### Media
| Endpoint | Method | Description |
|---|---|---|
| `/api/admin/media` | GET | List (filter `?q=`) |
| `/api/admin/media` | POST | Upload (`multipart/form-data`, field `file`); images/PDF up to 8 MB; returns `{ url }` |
| `/api/admin/media?id=` | PUT | Update alt text / title / caption |
| `/api/admin/media?id=` | DELETE | Delete file + record |

### System
| Endpoint | Method | Description |
|---|---|---|
| `/api/admin/stats` | GET | Dashboard counters + recent activity |
| `/api/admin/settings` | GET | All settings key/values |
| `/api/admin/settings` | PUT | Upsert settings (`{ key: value, … }`) |
| `/api/admin/users` | GET | List users (admin only) |
| `/api/admin/users` | POST | Create user (admin only; default password `changeme123`) |
| `/api/admin/users?id=` | PUT | Toggle active / rename / role (admin only) |
| `/api/admin/audit` | GET | Recent audit-log entries (admin only) |

### Setup (deploy / DB tooling)

`GET /api/setup` returns the connection + migration status:

```json
{
  "status": {
    "connected": true,
    "host": "localhost", "port": 3306, "database": "agentverse",
    "version": "10.11.14-MariaDB",
    "systemSeeded": true,
    "files": [{ "name": "schema.sql", "applied": true }, { "name": "seed.sql", "applied": true }]
  }
}
```

`POST /api/setup` with `{ "action": "…" }` runs a database operation:

| Action | Effect |
|---|---|
| `migrate` | Apply every pending `.sql` file in `database/` (schema + seed on a fresh DB) |
| `schema` | (Re)run `database/schema.sql` |
| `seed` | (Re)run `database/seed.sql` |
| `file:<name>` | Run one file, e.g. `file:2026-08-15-add-column.sql` |
| `query:<sql>` | Run ad-hoc SQL; returns rows (SELECT) or `{ affectedRows, insertId }`. Disabled in production unless `ENABLE_SETUP_QUERY=true` |

**Access control**

- **Admin session**: always allowed.
- **Before seeding** (the `users` table is empty or missing): the `x-setup-secret` header must match `SETUP_SECRET`. In production `SETUP_SECRET` is mandatory (bootstrap is locked without it); in development with no secret configured the endpoint is open.
- **Seed check fails** (DB unreachable, wrong credentials…): fails closed — only the setup secret or an admin session is accepted.
- **After seeding**: `admin` role only (`401`/`403` otherwise); the setup secret no longer grants access.
- When `seed.sql` is applied, the default admin password is replaced (`ADMIN_INITIAL_PASSWORD`, or a random one shown once in production).
- Applied files are tracked in the `schema_migrations` table; `CREATE DATABASE` / `USE <db>` lines inside SQL files are stripped (they are denied on shared hosting).

## Error shape

Non-2xx responses always use:
```json
{ "error": "human readable message" }
```

## Validation schemas

Defined in `src/lib/validation.ts` (`contactSchema`, `newsletterSchema`, `careerApplicationSchema`, `loginSchema`, `postSchema`, `faqSchema`, `jobSchema`, `sectionSchema`, `industrySchema`, `learnSchema`, `caseStudySchema`, `pageSchema`, `contentCalendarSchema`, `redirectSchema`). These are the single source of truth — frontend forms and route handlers share them.
