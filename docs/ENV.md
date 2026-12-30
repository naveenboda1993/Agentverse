# Environment variables

Copy `.env.example` → `.env.local` and fill in real values. Never commit `.env.local`.

## Required

| Variable | Example | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://agentverseai.in` | Public URL, **no trailing slash**. Used by `sitemap.xml`, canonical/OG URLs, and JSON-LD. |
| `DB_HOST` | `127.0.0.1` | MySQL host. On shared hosting use the host from cPanel (often `localhost`). |
| `DB_PORT` | `3306` | MySQL port. Local dev in this repo uses a dedicated instance on `3307`. |
| `DB_USER` | `agentverse` | MySQL user. |
| `DB_PASSWORD` | `…` | MySQL password. |
| `DB_NAME` | `agentverse` | Database name. |
| `AUTH_SECRET` | `openssl rand -base64 32` | Signs the admin session JWT. Must be stable across restarts (users get logged out if it changes). |

## Optional

| Variable | Default | Notes |
|---|---|---|
| `DB_CONNECTION_LIMIT` | `10` | Connection-pool size. Keep ≤ 10 on shared hosting. |
| `ADMIN_EMAIL` | `admin@agentverseai.in` | Documented default admin email created by `database/seed.sql`. |
| `ADMIN_INITIAL_PASSWORD` | *(empty)* | Password set for the seeded admin right after `seed.sql` runs (min 12 chars). If empty **in production**, a random password is generated and shown once in the `/setup` output. In development the public default `Agentverse@2026` is kept, but any login with it is forced to change it before using the CMS. |
| `AUTH_SESSION_HOURS` | `24` | Admin session lifetime in hours. |
| `STUDENT_SESSION_DAYS` | `30` | Learner (LMS) session lifetime in days. |
| `API_JWT_SECRET` | falls back to `AUTH_SECRET` | Signs mobile/desktop app access tokens (`/api/v1`). Changing it signs out app access tokens; refresh tokens keep working. |
| `API_ACCESS_TOKEN_MINUTES` | `15` | App access token lifetime. |
| `API_REFRESH_TOKEN_DAYS` | `30` | App refresh token lifetime (rotates on every refresh). |
| `EXPO_ACCESS_TOKEN` | *(empty)* | Only needed if "Enhanced push security" is on in the Expo dashboard; sent when the server delivers mobile push notifications. |
| `API_ALLOWED_ORIGINS` | `app://agentverse` | Comma-separated origins allowed to call `/api/v1` cross-origin (the Electron app). Mobile apps don't need an entry. |
| `SETUP_SECRET` | *(empty)* | Shared secret for `/setup` **before** the DB is seeded (sent as `x-setup-secret`). **Required in production** — without it bootstrap is locked. Also accepted when the seed check fails (DB unreachable) so you can diagnose; never grants access once seeded — then only an admin login works. |
| `ENABLE_SETUP_QUERY` | `false` | Enables the raw "Run a query" SQL box on `/setup` in production (admins only). Always on in development. |
| `UPLOAD_DIR` | `./storage/uploads` | Writable folder for all runtime uploads: media, resumes, course/lesson files, assignment submissions and videos (outside `public/`, served by route handlers). A relative path resolves against the app folder. **Production: set an absolute path outside the deployed app folder** (e.g. `/home/<user>/agentverse-uploads` on Hostinger), because the default `storage/uploads` lives inside the app folder and is wiped by every redeploy. Files in the old `public/uploads` are still found. |
| `CONTENT_CACHE_SECONDS` | `60` | How long public-page DB queries are cached in memory. Any CMS write clears the cache immediately. `0` disables. |
| `TRUSTED_PROXY_HOPS` | `1` | Number of reverse proxies in front of the app; used to read the real client IP from `X-Forwarded-For` for rate limiting (`X-Real-IP` is preferred when present). |
| `TRUST_CLOUDFLARE` | `false` | Trust `CF-Connecting-IP` (only if all traffic comes through Cloudflare). |
| `NEXT_PUBLIC_GA_ID` | *(empty)* | Google Analytics 4 Measurement ID → injects gtag. |
| `NEXT_PUBLIC_CLARITY_ID` | *(empty)* | Microsoft Clarity ID → injects Clarity script. |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | *(empty)* | Plausible analytics domain → injects Plausible script. |
| `OPENROUTER_API_KEY` | *(empty)* | **Server-side only.** When set, the website chatbot calls [OpenRouter](https://openrouter.ai) directly and adds live CMS content (services, industries, courses, FAQs, contact settings) to the system prompt. n8n then becomes an optional fallback. Replies follow the visitor's language (English, Hindi, Telugu, Hinglish, Tenglish). |
| `OPENROUTER_MODEL` | `anthropic/claude-haiku-5.5` | OpenRouter model id (see openrouter.ai/models). |
| `OPENROUTER_FALLBACK_MODELS` | `qwen/qwen3.8-flash` | Comma-separated models OpenRouter tries if the main one fails. Set to an empty value for none. |
| `OPENROUTER_MAX_TOKENS` | `700` | Maximum reply length in tokens. |
| `N8N_CHAT_WEBHOOK_URL` | *(empty)* | **Server-side only.** n8n webhook URL(s) for the chatbot; the browser only talks to `/api/chat`. Single URL or comma-separated list for failover. n8n must answer `{ "output": "..." }`. (The old `NEXT_PUBLIC_N8N_CHAT_WEBHOOK_URL` is still read server-side for compatibility — rename it so the URL is no longer shipped to browsers.) |
| `N8N_CHAT_SYSTEM_PROMPT` | *(built-in)* | System prompt added by the server to every request (`systemPrompt` in the payload; also the base prompt for OpenRouter). Visitors cannot see or change it. |
| `N8N_CHAT_SECRET` | *(empty)* | Optional; sent as `x-agentverse-secret` header so the n8n webhook can reject other callers (enable Header Auth on the Webhook node). |
| `SMTP_HOST` | *(empty)* | SMTP server for email notifications. When empty, submissions are only stored in MySQL. |
| `SMTP_PORT` | `587` | SMTP port. |
| `SMTP_USER` | *(empty)* | SMTP username. |
| `SMTP_PASS` | *(empty)* | SMTP password. |
| `SMTP_FROM` | `AgentVerse Technologies <no-reply@agentverseai.in>` | From address for outbound mail. |

## Notes

- Prefix `NEXT_PUBLIC_` variables are inlined into the client bundle at build time — change them only when rebuilding.
- Server-only variables (`DB_*`, `AUTH_SECRET`, `SMTP_*`) are never exposed to the browser.
- Site settings editable in `/admin/settings` are stored in the `settings` table. They take precedence at runtime where wired (footer text, contact info, newsletter blurb, analytics IDs). Analytics IDs fall back to the matching env variable when the DB setting is empty.
