# Deployment

The site is a standard Node.js Next.js app backed by MySQL. It does **not** require Docker. Choose the option that matches your hosting.

## 1. Shared hosting (cPanel / Hostinger / SiteGround)

**Node version**

Next.js 16 requires **Node ≥ 20.9** (`engines` is set in `package.json`, so Node-version-aware hosts pick it up automatically). On Hostinger, verify the build settings select Node 20, 22, or 24 — a Node 18 build will fail the engine check.

**Database**

Easiest path: deploy the app, then visit **`/setup`** and click **Run all pending**. It connects with your `DB_*` env vars, applies `schema.sql` then `seed.sql` (idempotently), tracks applied files in the `schema_migrations` table, and can also run ad-hoc SQL. Useful for shared hosts where `CREATE DATABASE` is denied — the setup route strips those statements automatically.

Alternatively, import manually through phpMyAdmin: select your database → Import → `database/schema.sql`, then `database/seed.sql`.

**Node app**

1. Push/upload the project files (excluding `.git`, `node_modules`, `.next`, `.env.local`).
2. Run `npm ci` and `npm run build` (devDependencies like `typescript`/`sharp` are needed for the build, so don't use `--omit=dev`).
3. Start with `npm run start` (the script already honors `$PORT`) and point a reverse proxy / `.htaccess` rule at it.

**Old-glibc hosts (e.g. Hostinger)**

Hostinger's build server ships glibc < 2.29, so Next's native SWC/Turbopack bindings cannot load. Two fixes are already in the repo:
- `next.config.mjs` (plain ESM, no SWC compilation needed) instead of `next.config.ts`
- `npm run build` runs **`next build --webpack`** — webpack works through the wasm SWC fallback that the old-glibc host *can* run. Builds are slower than Turbopack; expect several minutes.

**.htaccess (Apache proxy example)**
```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteRule ^(.*)$ http://127.0.0.1:8080/$1 [P,L]
</IfModule>
```

## 2. VPS / dedicated (Ubuntu example)

```bash
# Dependencies
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs mariadb-server nginx git

# Database
sudo mysql < database/schema.sql
sudo mysql < database/seed.sql

# App
cd /srv/agentverse
cp .env.example .env.local && nano .env.local   # DB_*, AUTH_SECRET
npm ci && npm run build
```

Run as a service (`/etc/systemd/system/agentverse.service`):

```ini
[Unit]
Description=AgentVerse Next.js
After=network.target mariadb.service

[Service]
Type=simple
WorkingDirectory=/srv/agentverse
Environment=NODE_ENV=production
ExecStart=/usr/bin/npm run start -- -p 3000
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now agentverse
```

Nginx reverse proxy:

```nginx
server {
    listen 80;
    server_name agentverseai.in www.agentverseai.in;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Add TLS with `sudo certbot --nginx`. Optional: run `pm2 start npm --name agentverse -- start` instead of systemd.

## 3. Vercel / serverless (fastest, but MySQL must be reachable)

1. Push to GitHub and import into Vercel.
2. Set the same env vars (see [ENV.md](ENV.md)); `DB_HOST` must allow remote connections (use a managed DB like PlanetScale / Railway / Aiven, or a VPS-hosted MariaDB bound to 0.0.0.0 with a firewall).
3. Uploads use local disk, which is not persistent on Vercel — for image uploads set `UPLOAD_DIR` to a writable mount (e.g. Vercel Blob or a mounted disk) — files written at runtime are served by the `/uploads/media/[file]` route, not from `public/`.

> Recommendation: shared hosting or a $4–8 VPS keeps MySQL + file uploads on the same box and matches the spec's "no Docker, easy to deploy" requirement.

## Health checks after deploy

```bash
curl -sI https://agentverseai.in/ | head -1        # 200
curl -s https://agentverseai.in/sitemap.xml | grep -c "<url>"   # > 0
curl -s https://agentverseai.in/robots.txt | grep admin        # /admin disallowed
```

## Production checklist

- [ ] `AUTH_SECRET` is a long random value (`openssl rand -base64 32`)
- [ ] Admin password changed from the seeded default (the CMS forces this if the default is still used)
- [ ] `SETUP_SECRET` set before first-run `/setup`; `ENABLE_SETUP_QUERY` left `false`
- [ ] Chatbot: `OPENROUTER_API_KEY` set (recommended), or `N8N_CHAT_WEBHOOK_URL` (server-side) set, old `NEXT_PUBLIC_N8N_*` vars removed, `Ai-chat.json` workflow imported and active
- [ ] Old `public/uploads/*` (if any) moved to `UPLOAD_DIR` — especially `resumes/`
- [ ] `NEXT_PUBLIC_SITE_URL` set to the real domain (used by sitemap + canonical URLs)
- [ ] `DB_CONNECTION_LIMIT` ≤ 10 on shared hosting
- [ ] `UPLOAD_DIR` (default `storage/uploads`) is writable and survives redeploys
- [ ] Backups scheduled (see [BACKUP.md](BACKUP.md))
- [ ] `npm run build` and `npm run lint` pass in CI
