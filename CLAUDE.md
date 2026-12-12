# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Corporate website + admin CMS + LMS for AgentVerse Technologies (agentverseai.in): Next.js 16 App Router, React 19, TypeScript strict, Tailwind v4, MySQL/MariaDB via `mysql2`. Deployed on Hostinger shared hosting (single `next start` process, LiteSpeed in front). The monorepo also holds client apps that use the same backend and database:

- `apps/mobile` — Expo (Android/iOS/tablets), **no sign-in**, uses public `/api/v1` endpoints only.
- `apps/desktop` — Electron (Windows/macOS/Linux), a secure shell around the live site, so it has every web feature and uses the website login. **File uploads are web-browser only**; the desktop preload blocks pickers/drops/pastes and offers "Open in browser".
- `packages/shared` (`@agentverse/shared`) — zod schemas and response types for `/api/v1`, consumed by the apps as **type-only imports**. Wired through tsconfig `paths`, not npm workspaces (the root lockfile doesn't include the apps).

`apps/` is excluded from the root `tsconfig.json` and ESLint (`apps/**`); each app has its own `package.json`, and there's no root workspace install for them.

## Commands (root web app)

```bash
npm run dev          # http://localhost:3000
npm run build        # next build --webpack (webpack on purpose: Hostinger's old glibc); needs AUTH_SECRET set
npm run start        # honors $PORT
npm run lint         # ESLint, must pass clean
npm run typecheck    # tsc --noEmit
npm run fmt          # Prettier (fmt:check to verify)
```

There is no test suite. Verify with `lint` + `typecheck` (+ `build`).

Apps: `cd apps/mobile && npx expo start`; `cd apps/desktop && npm start` / `npm run dist`. Desktop installers are built by `.github/workflows/desktop.yml` (manual run or `desktop-v*` tag).

If `package.json` dependencies change, regenerate the lockfile too (`npm install --package-lock-only --allow-remote=all` with npm ≥12); a stale lockfile breaks `npm ci` on deploy.

## Architecture

- **Rendering:** public pages are Server Components in `src/app/(site)/`, `force-dynamic`, reading MySQL through `src/lib/content.ts`. No client data fetching for public content.
- **DB access:** only via helpers in `src/lib/db.ts` (`query<T>`, `queryOne`, `insert`, `execute`), always parameterized. Writes to content tables automatically clear the in-process cache in `src/lib/content-cache.ts` (`CONTENT_CACHE_SECONDS`), so admin edits show immediately. When adding a content table, add it to `CONTENT_TABLES` there.
- **Three auth systems, don't mix them:**
  - CMS staff: `av_session` JWT cookie (jose), `src/lib/auth.ts` + `src/middleware.ts` (guards `/admin` and `/api/admin`). Roles `admin`/`editor`/`author`/`viewer`. Use `requireAdmin()`/`requireEditor()` in pages, `requireApiAdmin()` (+ `requireSameOrigin()` for mutations, `src/lib/admin.ts`) in routes, and log mutations to `audit_logs`. A login with the seeded default password gets a restricted session that can only change the password.
  - LMS learners: `av_student` cookie, `src/lib/student-auth.ts`, `src/lib/lms/*`, routes under `/api/lms` and `/api/students`.
  - Apps: Bearer tokens on `/api/v1` (`src/lib/api/tokens.ts`: 15-minute access JWT, rotating refresh tokens in `api_refresh_tokens`; reuse revokes the token family). Use the `apiJson`/`apiError`/`apiPreflight`/`readJson` helpers in `src/lib/api/http.ts`, which handle CORS via `API_ALLOWED_ORIGINS`. Never break an existing `/api/v1` response shape: add fields or add `/api/v2`. Contract: `docs/API_V1.md`.
- **Uploads** (media, post/course images, resumes, assignment submissions) accept cookie sessions only, never app tokens. Files are content-sniffed, renamed to UUIDs, and stored outside `public/` in `UPLOAD_DIR`. Media is served by `/uploads/media/[file]`, resumes only via an admin route.
- **Validation:** zod schemas in `src/lib/validation.ts` for every input. Rate limiting is in-memory (`src/lib/rate-limit.ts`), keyed by `src/lib/client-ip.ts`.
- **Database schema/setup:** `database/*.sql` (top level) are applied once each by the `/setup` page (`src/lib/setup.ts`, tracked in `schema_migrations`). New schema changes go in a new top-level `.sql` file that is safe to re-run. `database/migrations/` is not applied by `/setup`.
- **SEO:** always build page metadata with `buildMetadata` (`src/lib/seo.ts`). It keeps titles ≤ 60 chars (drops the brand suffix when needed) and clamps descriptions to 155. Site-wide constants, per-service/industry SEO and author profiles live in `src/lib/site.ts`. JSON-LD is in `src/lib/schema.tsx`. `Markdown.tsx` demotes `h1` → `h2` so pages keep a single H1. `src/app/sitemap.ts`, `robots.ts` and `llms.txt/route.ts` are generated from the DB.
- **App notifications and releases:** `src/lib/api/apps.ts` sends mobile push through the Expo push API (batches of 100; `DeviceNotRegistered` tokens are deactivated). Desktop apps poll `/api/v1/notifications`. Version gates come from the `app_config` table via `/api/v1/config`. Admin UI is at `/admin/apps`. Process: `docs/APP_RELEASES.md`.
- **Chatbot:** the browser only calls `/api/chat`; `src/lib/chat.ts` calls OpenRouter when `OPENROUTER_API_KEY` is set (system prompt + live CMS knowledge from `src/lib/chat-knowledge.ts`), otherwise or on failure the n8n webhook(s) (`N8N_CHAT_WEBHOOK_URL`, with failover). `Ai-chat.json` is the n8n workflow.
- **Security headers / CSP** are in `next.config.mjs`. Adding a third-party embed or script requires updating the CSP there.

## Conventions

- Files use LF in the repo (`.gitattributes`), but some working-tree files are CRLF. Match the existing line endings when editing.
- Env vars are documented in `.env.example` and `docs/ENV.md`. Keep both updated when adding one.
- More detail lives in `docs/` (ARCHITECTURE, DATABASE, API, API_V1, LMS, DEPLOYMENT, SEO, CMS_GUIDE, BACKUP) and in each app's README.
