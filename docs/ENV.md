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
| `ADMIN_EMAIL` | `admin@agentverseai.in` | Default admin email used by `database/seed.sql`. |
| `ADMIN_PASSWORD` | — | Default admin password used by `database/seed.sql`. |
| `AUTH_SESSION_HOURS` | `24` | Admin session lifetime in hours. |
| `UPLOAD_DIR` | `./public/uploads` | Writable folder for media + resumes. Set an absolute path in production. |
| `NEXT_PUBLIC_GA_ID` | *(empty)* | Google Analytics 4 Measurement ID → injects gtag. |
| `NEXT_PUBLIC_CLARITY_ID` | *(empty)* | Microsoft Clarity ID → injects Clarity script. |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | *(empty)* | Plausible analytics domain → injects Plausible script. |
| `SMTP_HOST` | *(empty)* | SMTP server for email notifications. When empty, submissions are only stored in MySQL. |
| `SMTP_PORT` | `587` | SMTP port. |
| `SMTP_USER` | *(empty)* | SMTP username. |
| `SMTP_PASS` | *(empty)* | SMTP password. |
| `SMTP_FROM` | `AgentVerse Technologies <no-reply@agentverseai.in>` | From address for outbound mail. |

## Notes

- Prefix `NEXT_PUBLIC_` variables are inlined into the client bundle at build time — change them only when rebuilding.
- Server-only variables (`DB_*`, `AUTH_SECRET`, `SMTP_*`) are never exposed to the browser.
- Site settings editable in `/admin/settings` are stored in the `settings` table. They take precedence at runtime where wired (footer text, contact info, newsletter blurb, analytics IDs). Analytics IDs fall back to the matching env variable when the DB setting is empty.
