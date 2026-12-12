# AgentVerse Technologies — Website + CMS

Production-ready corporate website and admin CMS for **AgentVerse Technologies** (agentverseai.in).

Built with **Next.js 16 (App Router, TypeScript, Tailwind CSS v4)** and **MySQL/MariaDB**. All content is stored in a relational database and editable through a password-protected admin panel at `/admin`.

The same backend and database also serve two client apps:

| App | Platforms | Sign-in | Details |
| --- | --- | --- | --- |
| [`apps/mobile`](apps/mobile/README.md) | Android, iPhone, iPad, Android tablets (Expo) | None: home, services, blog, contact form (enquiries appear in Admin → Leads) | Uses the public [`/api/v1`](docs/API_V1.md) endpoints |
| [`apps/desktop`](apps/desktop/README.md) | Windows, macOS, Linux (Electron) | Website login (learners and staff) | Shows the live website, so every web feature is included |

File uploads are available **only in the web browser**. The desktop app sends upload actions to the browser, and the mobile app has none.

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
#   → set DB_* connection values and a strong AUTH_SECRET

# 3. Create the database and load schema + demo content
mysql -h 127.0.0.1 -P 3307 -u agentverse -p agentverse < database/schema.sql
mysql -h 127.0.0.1 -P 3307 -u agentverse -p agentverse < database/seed.sql
#   (shared hosting: import the same files through phpMyAdmin)

# 4. Run
npm run dev        # http://localhost:3000
npm run build && npm run start   # production
```

Admin login after seeding: `admin@agentverseai.in` at `/admin/login`.

- **Production:** seed through `/setup` with `SETUP_SECRET` set. The admin password is taken from
  `ADMIN_INITIAL_PASSWORD`, or generated and shown once in the setup output.
- **Local / phpMyAdmin import:** the seed's public default password still works, but the CMS
  forces you to choose a new one right after signing in.

## Pages

| Area       | Routes                                                        |
| ---------- | ------------------------------------------------------------- |
| Home       | `/`                                                           |
| Solutions  | `/services`, `/services/[slug]` (8 services)                  |
| Industries | `/industries`, `/industries/[slug]` (6 industries)            |
| Content    | `/blog`, `/blog/[slug]`, `/learn`, `/learn/[category]/[slug]` |
| Academy    | `/courses`, `/courses/[slug]`, lesson player, `/dashboard`, `/login`, `/register`, `/certificates/[code]` — see [LMS.md](docs/LMS.md) |
| Company    | `/about`, `/case-studies`, `/faq`, `/careers`, `/contact`     |
| Legal      | `/privacy-policy`, `/terms`                                   |
| SEO        | `/sitemap.xml`, `/robots.txt`                                 |
| Chatbot    | `/unsubscribe`, floating widget on all pages (→ `/api/chat` → OpenRouter, or n8n) |
| Admin CMS  | `/admin` + `/admin/login`                                     |
| Setup      | `/setup` (first-run DB deploy: schema + seed)                 |

## Project structure

```
apps/mobile/       Expo mobile app (no sign-in)
apps/desktop/      Electron desktop app (wraps the website; uploads in browser)
packages/shared/   @agentverse/shared: /api/v1 types and zod schemas for the apps
database/          schema.sql (24 tables), seed.sql, LMS and app-API schema files (applied via /setup)
docs/              architecture, database, API, deployment, env, CMS, SEO, backup
logos/             original "A" logo artwork + a transparent 1024px export (source for every icon)
public/logos/      resized brand assets (logo tile, favicon and app icons are generated from logos/)
src/app/           routes; (site) = public layout, admin/ = CMS, api/ = route handlers, api/v1 = app API
src/components/    layout, homepage sections, forms, admin UI, chat widget
src/lib/           db pool, content data layer, auth, validation (zod), SEO helpers
src/types/         shared TypeScript types
```

## Scripts

- `npm run dev` — development server
- `npm run build` — production build (`next build --webpack`; webpack is used so the build also works on old-glibc hosts like Hostinger)
- `npm run start` — serve the production build (honors `$PORT`)
- `npm run lint` — ESLint (must pass clean)
- `npm run typecheck` — TypeScript check
- `npm run fmt` — Prettier format

## Documentation

See the [`docs/`](docs/) folder:

- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — system design and data flow
- [LMS.md](docs/LMS.md) — courses, lessons, quizzes, assignments, certificates
- [DATABASE.md](docs/DATABASE.md) — all 24 tables and how they are used
- [API.md](docs/API.md) — public + admin API reference
- [APP_RELEASES.md](docs/APP_RELEASES.md) — push notifications, app updates and store releases
- [API_V1.md](docs/API_V1.md) — `/api/v1` for the mobile and desktop apps (tokens, content, contact)
- [DEPLOYMENT.md](docs/DEPLOYMENT.md) — shared hosting / VPS / Vercel setup
- [ENV.md](docs/ENV.md) — every environment variable explained
- [CMS_GUIDE.md](docs/CMS_GUIDE.md) — how to use the admin panel
- [SEO.md](docs/SEO.md) — metadata, structured data, sitemap maintenance
- [BACKUP.md](docs/BACKUP.md) — backup and restore procedures

## Tech stack

Next.js 16 · React 19 · TypeScript (strict) · Tailwind CSS v4 · anime.js 4 · mysql2 · bcryptjs · zod · jose (JWT) · react-markdown · remark-gfm · OpenRouter / n8n chatbot · Expo (mobile) · Electron (desktop)
