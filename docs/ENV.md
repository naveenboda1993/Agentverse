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
| `ADMIN_PASSWORD` | — | Documented default admin password (`Agentverse@2026`). **Note:** the seed stores a pre-hashed password; change the hash in `seed.sql` (or via the `/setup` query box) if you want a different default. |
| `AUTH_SESSION_HOURS` | `24` | Admin session lifetime in hours. |
| `SETUP_SECRET` | *(empty)* | Optional shared secret protecting the `/setup` route **before** the DB is seeded. When set, first-run setup calls must send `x-setup-secret`. After seeding, `/setup` requires an admin login regardless. |
| `UPLOAD_DIR` | `./public/uploads` | Writable folder for media + resumes. Set an absolute path in production. |
| `NEXT_PUBLIC_GA_ID` | *(empty)* | Google Analytics 4 Measurement ID → injects gtag. |
| `NEXT_PUBLIC_CLARITY_ID` | *(empty)* | Microsoft Clarity ID → injects Clarity script. |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | *(empty)* | Plausible analytics domain → injects Plausible script. |
| `NEXT_PUBLIC_N8N_CHAT_WEBHOOK_URL` | *(empty)* | n8n Chat Trigger webhook URL(s). When set, enables the AI chatbot widget on all public pages. Supports a **single URL or a comma-separated list** (e.g. `https://a.com/webhook/x,https://b.com/webhook/x`) for failover — the widget health-checks each and uses whichever server is online, failing over automatically. Expects n8n to return `{ output: "..." }` or `{ reply: "..." }` from the webhook response. |
| `NEXT_PUBLIC_N8N_CHAT_SYSTEM_PROMPT` | *(built-in)* | Custom system prompt sent with every chatbot request. When empty, uses the built-in AgentVerse assistant prompt. The prompt is sent as `systemPrompt` in the webhook payload — your n8n AI Agent node should read it from `{{ $json.systemPrompt }}`. |
| `SMTP_HOST` | *(empty)* | SMTP server for email notifications. When empty, submissions are only stored in MySQL. |
| `SMTP_PORT` | `587` | SMTP port. |
| `SMTP_USER` | *(empty)* | SMTP username. |
| `SMTP_PASS` | *(empty)* | SMTP password. |
| `SMTP_FROM` | `AgentVerse Technologies <no-reply@agentverseai.in>` | From address for outbound mail. |

## Notes

- Prefix `NEXT_PUBLIC_` variables are inlined into the client bundle at build time — change them only when rebuilding.
- Server-only variables (`DB_*`, `AUTH_SECRET`, `SMTP_*`) are never exposed to the browser.
- Site settings editable in `/admin/settings` are stored in the `settings` table. They take precedence at runtime where wired (footer text, contact info, newsletter blurb, analytics IDs). Analytics IDs fall back to the matching env variable when the DB setting is empty.
