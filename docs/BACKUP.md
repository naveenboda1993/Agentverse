# Backup & restore

Everything important is in MySQL; uploads live on disk in `storage/uploads` (or `UPLOAD_DIR`; older installs may also have `public/uploads`).

## What to back up

1. **Database** — all content, settings, users, leads, audit logs.
2. **Uploads** — media + resumes (`storage/uploads/**` or `UPLOAD_DIR`).
3. **Config** — `.env.local` (secrets) and any hand-edited content files.

## Backup

### Database (CLI)

```bash
# One-shot dump
mysqldump -h 127.0.0.1 -P 3306 -u agentverse -p agentverse \
  --single-transaction --routines --triggers > agentverse-$(date +%F).sql

# Daily cron (crontab -e)
0 3 * * * mysqldump -h 127.0.0.1 -P 3306 -u agentverse -p'<pass>' \
  --single-transaction agentverse | gzip > /var/backups/agentverse-$(date +\%F).sql.gz
```

> Shared hosting: use the backup tools in phpMyAdmin or the host's daily backup feature; export **Full database** (`agentverse`).

### Uploads

```bash
tar czf uploads-$(date +%F).tar.gz -C /srv/agentverse storage/uploads
```

Keep the last 14 daily + 6 monthly snapshots, and store one copy off-box (S3, Google Drive, host backup).

## Restore

### Database

```bash
# 1. Recreate schema (idempotent, drops existing tables)
mysql -h 127.0.0.1 -P 3306 -u agentverse -p agentverse < database/schema.sql

# 2. Restore the backup
mysql -h 127.0.0.1 -P 3306 -u agentverse -p agentverse < agentverse-2026-08-14.sql

# phpMyAdmin: Import → the schema.sql, then your backup .sql (in that order)
```

> If the backup already contains table definitions, you can skip `schema.sql` and import only the backup. Using both is always safe because the schema drops and recreates each table.

### Uploads

```bash
tar xzf uploads-2026-08-14.tar.gz -C /srv/agentverse
chown -R www-data:www-data storage/uploads
```

## Verification

After a restore, check:

```bash
curl -sI https://<domain>/ | head -1          # 200
curl -s https://<domain>/blog | grep -c "AI"  # content visible
curl -s https://<domain>/admin/login -o /dev/null -w "%{http_code}\n"  # 200
```

Then log into `/admin` and confirm posts, FAQs, media, and leads are present.
