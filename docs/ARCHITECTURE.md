# Architecture

## Overview

AgentVerse is a **server-rendered Next.js application** (App Router) that reads and writes all content from a **MySQL/MariaDB** database. Public pages are rendered server-side on every request (`export const dynamic = "force-dynamic"`) so content changes are visible immediately after the CMS saves them — no rebuilds required. This keeps deployment practical on cheap shared hosting.

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  Browser                    │  HTTP  │  Next.js 16 (Node runtime)   │
│  Public pages + /admin CMS  │ ─────► │  App Router                  │
│  + Chat Widget (client)     │        │  • Server Components render  │
└─────────────────────────────┘        │    pages from MySQL at req.  │
                                       │  • Route handlers = REST API │
┌─────────────────────────────┐        │  • /admin uses JWT cookie    │
│  n8n (external)             │ ◄────► │  • /api/chat → n8n webhook   │
│  Webhook + Google Gemini    │        └──────────┬───────────────────┘
└─────────────────────────────┘                   │ mysql2/promise pool
                                       ┌──────────▼───────────────────┐
                                       │  MySQL / MariaDB             │
                                       │  24 tables (database/schema) │
                                       └──────────────────────────────┘
```

## Request flow

### Public pages (e.g. `/services/ai-agents`)

1. Request hits the `(site)` route group; the root layout provides fonts, the `(site)` layout renders `<Header/>` / `<Footer/>` and JSON-LD.
2. The page is a Server Component. It calls the **data layer** in `src/lib/content.ts` (e.g. `getServiceBySlug`).
3. The data layer queries MySQL via the shared pool in `src/lib/db.ts` and returns fully typed records.
4. The page renders HTML, applies metadata from `buildMetadata` (src/lib/seo.ts), and includes JSON-LD (src/lib/schema.tsx).

### Form submissions (contact / newsletter / job applications)

1. Client components validate with browser attributes and submit `FormData`/JSON to `/api/contact`, `/api/newsletter`, `/api/careers/apply`.
2. Route handlers validate the payload with **zod** (src/lib/validation.ts), apply a simple rate limiter (src/lib/rate-limit.ts), and write to MySQL.
3. Optional email delivery is triggered from env-configured SMTP; if SMTP is empty the submission is simply stored.

### Admin CMS

1. `POST /api/admin/login` verifies `bcrypt` against `users.password_hash` and issues a **jose JWT** stored in an `httpOnly` cookie `av_session`.
2. The `admin/(cms)/layout.tsx` guards every CMS route with `requireAdmin()` (redirects to `/admin/login`).
3. API routes under `/api/admin/*` call `requireApiAdmin()` and, for mutations, record the action in `audit_logs`.
4. The CMS is built from Server Components for lists (direct DB reads) plus small client components for forms/tables (`src/components/admin/*`).

### Database setup (`/setup`)

The `/setup` page + `/api/setup` route deploy and maintain the schema on any environment (local, or shared hosts like Hostinger that deny `CREATE DATABASE`). It reads `.sql` files from `database/`, applies pending ones (schema first, then seed), tracks them in the `schema_migrations` table, and can run ad-hoc SQL. Access: open before the DB is seeded (guarded by `SETUP_SECRET` if set), admin-only afterwards. Logic lives in `src/lib/setup.ts`.

### AI Chatbot (n8n integration)

The site includes a floating chat widget (`src/components/chat/`). The browser only talks to our own `/api/chat` route; the server (`src/lib/chat.ts`) calls OpenRouter when `OPENROUTER_API_KEY` is set (adding live CMS knowledge from `src/lib/chat-knowledge.ts` to the prompt), otherwise or on failure it forwards to the n8n webhook, so the webhook URL and system prompt are never exposed and the CSP can stay same-origin.

1. The `ChatWidget` component renders a floating button (bottom-right). Clicking it expands a chat panel.
2. User messages are POSTed as JSON `{ message, history, sessionId }` to `/api/chat` (rate-limited per IP), which adds `systemPrompt` and forwards to `N8N_CHAT_WEBHOOK_URL` (with failover across comma-separated URLs). `Ai-chat.json` is the matching n8n workflow (Webhook → AI Agent + Gemini + memory keyed by `sessionId` → Respond to Webhook; health checks are answered without calling the LLM).
3. The n8n workflow receives the webhook, processes it through an AI Agent node (powered by Google Gemini), and responds via "Respond to Webhook".
4. The widget expects `{ output: "..." }`, `{ reply: "..." }`, `{ text: "..." }`, or `{ message: "..." }` in the response body.
5. Messages are persisted in `localStorage` (max 50) for cross-page continuity.
6. After 3+ user messages, a lead-capture email form appears (submits to `/api/newsletter`).
7. Quick-reply suggestion chips are shown before the first user message.

The widget is client-rendered (`ssr: false`); `GET /api/chat` reports whether the bot is configured and online (cached 60 s).

## Layers

| Layer | Location | Responsibility |
|---|---|---|
| Routes / pages | `src/app/(site)/`, `src/app/admin/(cms)/` | HTTP surfaces, rendering |
| Route handlers | `src/app/api/*` | Validation, auth, persistence |
| Data layer | `src/lib/content.ts` | Typed queries for public content |
| Repository | `src/lib/db.ts` | Connection pool + typed query helpers |
| Domain helpers | `src/lib/seo.ts`, `schema.tsx`, `auth.ts`, `validation.ts` | Cross-cutting concerns |
| UI | `src/components/` | Header/Footer, homepage sections, forms, admin, chat widget |

## Security model

- **Auth**: JWT (HS256, `jose`) in `httpOnly` + `SameSite=Lax` cookie; secret from `AUTH_SECRET`.
- **Passwords**: bcrypt with cost 12; never stored in plain text.
- **Roles**: `admin`, `editor`, `author`, `viewer`. Only `admin` can manage users/audit; `author` is redirected from publish-related admin pages by `requireEditor()`.
- **Validation**: every public and admin input goes through zod schemas before touching the DB (SQL is parameterized everywhere).
- **Sessions**: every request re-checks the user in MySQL, so deactivation/role changes apply immediately. Logging in with the public default password yields a restricted session that can only change the password.
- **Rate limiting**: in-memory limiter on login, contact, newsletter, careers and chat, keyed by a proxy-aware client IP (`src/lib/client-ip.ts`) that cannot be spoofed via `X-Forwarded-For`.
- **Uploads**: content-sniffed type allow-list + 8 MB cap for media; 5 MB PDF/DOCX for resumes; files renamed to UUIDs and stored outside `public/` (`UPLOAD_DIR`). Media is served by `/uploads/media/[file]`; resumes only via an admin-only download route.
- **Caching**: public content queries are cached in memory (`src/lib/content-cache.ts`, `CONTENT_CACHE_SECONDS`), cleared automatically on any write to a content table.
- **Setup**: `/setup` needs `SETUP_SECRET` for first-run bootstrap (mandatory in production), fails closed if the DB check errors, and is admin-only once seeded. Raw SQL is disabled in production unless `ENABLE_SETUP_QUERY=true`.
- **Headers**: `next.config.mjs` adds CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS (production).
- **robots.txt** disallows `/admin`.

## Route groups

- `src/app/(site)/` — the public website (own layout with Header/Footer). URL segments are unaffected by the `(site)` group.
- `src/app/admin/` — the CMS. `admin/login` is outside the guarded layout; everything else lives in `admin/(cms)/` and is wrapped by the authenticated shell (sidebar layout).

## Conventions

- TypeScript strict; ESLint must pass (`npm run lint`).
- All DB queries use `mysql2` `execute()` (prepared statements) — never string-concatenated values.
- Row types are declared at the call site; the `query<T>` helper enforces them.
- Public pages are server-rendered (no client data fetching) for SEO and simplicity.
