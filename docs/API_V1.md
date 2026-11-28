# App API (`/api/v1`)

The API used by the mobile app (Expo: Android, iOS, tablets) and the desktop app (Electron: Windows, macOS, Linux). It runs inside this Next.js app and uses the same MySQL database as the website.

- Versioned under `/api/v1`, separate from the website's own `/api/*` routes, so the website can change without breaking installed apps.
- Auth uses **Bearer tokens**, not cookies. The website keeps its cookie sessions unchanged.
- **Sign-in is for the website and the desktop app only.** The mobile app uses only the public endpoints below (content and contact) and never signs in.
- The desktop app ([`apps/desktop`](../apps/desktop/README.md)) shows the live website, so today it signs in with the website's own login (cookies in its persistent profile) and doesn't call `/api/v1`. The token endpoints below are ready for native desktop features that need them later.
- Request and response types live in [`packages/shared`](../packages/shared/src) (`@agentverse/shared`) and are shared with the apps.
- **No uploads.** File uploads stay in the website only. Upload routes accept website cookie sessions, never app tokens. Apps show uploaded files by URL and send users to the website (in their browser) to upload.

## Setup

1. Apply from `/setup` (or with the mysql client), after `schema.sql`:
   - `database/mobile_api_schema.sql` creates `api_refresh_tokens` (sign-in).
   - `database/mobile_app_leads.sql` adds `contact_submissions.source`, so Admin → Leads can mark mobile enquiries. Until it runs, mobile enquiries are still saved, without the badge.
   - `database/mobile_push_releases.sql` creates `app_devices`, `app_notifications` and `app_config` (push notifications and version checks). See [APP_RELEASES.md](APP_RELEASES.md).
2. Optional env vars (see [ENV.md](ENV.md)): `API_JWT_SECRET`, `API_ACCESS_TOKEN_MINUTES`, `API_REFRESH_TOKEN_DAYS`, `API_ALLOWED_ORIGINS`.

## Tokens

| Token | Lifetime | Where the app keeps it |
| --- | --- | --- |
| Access token (JWT) | 15 minutes | Memory |
| Refresh token | 30 days, **rotates on every refresh** | Electron `safeStorage` (OS keychain) |

- Send `Authorization: Bearer <accessToken>` on every request.
- When a request returns `401`, or shortly before `accessTokenExpiresAt`, call `/auth/refresh` once, store **both** new tokens, and retry.
- Using an old (already-rotated) refresh token signs that login out on every device it reached (`token_reused`). Make sure only one refresh runs at a time.
- Each request re-checks the database, so disabling an account or signing out a device takes effect immediately.

## Public endpoints (no sign-in; used by the mobile app)

Read endpoints are cached for 5 minutes (`Cache-Control: public, max-age=300`) unless noted. Types: `packages/shared/src/api/content.ts` and `apps.ts`.

| Endpoint | Returns |
| --- | --- |
| `GET /api/v1/home` | `{ site, services, latestPosts }`: company details (name, tagline, email, phone, WhatsApp, location, social links), service summaries, 5 latest/featured posts. Also (optional, app 1.1+): `intro`, `highlights`, `whatWeDo`, `agentComparison`, `process`, `industries`, `caseStudies` (max 3), `faqs` (max 5). The copy is shared with the website home page (`src/lib/home-content.ts`) |
| `GET /api/v1/services` | `{ services }` |
| `GET /api/v1/services/:slug` | `{ service }` with `content` and `contentFormat` (`markdown` or `html`) |
| `GET /api/v1/posts?page=1&pageSize=10` | `{ posts, page, pageSize, total, hasMore }` (pageSize max 30) |
| `GET /api/v1/posts/:slug` | `{ post }` with `content`, `contentFormat`, `tags`, `updatedAt` |
| `POST /api/v1/contact` | `201 { success: true }` |
| `POST /api/v1/devices` | `{ success: true }`: registers an Expo push token `{ token, platform: "android" | "ios", appVersion?, deviceName? }`. Limit 20 per IP per hour |
| `DELETE /api/v1/devices` | `{ success: true }`: body `{ token }`, stops notifications to that device |
| `GET /api/v1/notifications?after=<id>&audience=desktop` | `{ notifications }`: sent notifications newer than `after` (max 10, newest first; cached 1 minute). Used by the desktop app |
| `GET /api/v1/config` | `{ android, ios, desktop }`, each `{ minVersion, latestVersion, updateUrl }`, set in Admin → Mobile & Desktop Apps |

`POST /api/v1/contact` body: `{ name, email, phone?, company?, service?, message, consent: true }`. It uses the same rules as the website form and saves to `contact_submissions` with `source = 'mobile_app'`, so it appears in **Admin → Leads**. Validation errors return `400 validation_failed` with `fieldErrors`. Limit: 5 per IP per 10 minutes. No file attachments.

Image URLs (`imageUrl`) are absolute.

## Sign-in endpoints (website and desktop app only)

### `POST /api/v1/auth/login`

```json
{ "email": "a@b.com", "password": "…", "accountType": "student", "deviceName": "Pixel 8" }
```

`accountType` is `student` (LMS learner, the default) or `staff` (CMS admin / editor / author). Returns:

```json
{
  "tokenType": "Bearer",
  "accessToken": "…",
  "accessTokenExpiresAt": "2026-11-28T10:15:00.000Z",
  "refreshToken": "…",
  "refreshTokenExpiresAt": "2026-12-28T10:00:00.000Z",
  "user": { "id": 1, "name": "…", "email": "…", "accountType": "student" }
}
```

Errors: `400 bad_request`, `401 invalid_credentials`, `403 account_disabled`, `403 password_change_required` (staff still on the default password), `429 rate_limited`.

### `POST /api/v1/auth/refresh`

`{ "refreshToken": "…" }` → a new token pair (same shape as login, without `user`). Errors: `401 unauthorized`, `401 token_reused`.

### `POST /api/v1/auth/logout`

- `{ "refreshToken": "…" }` signs out this device.
- `{ "allDevices": true }` with a Bearer token signs the account out everywhere.
- Always returns `{ "success": true }`.

### `GET /api/v1/me`

Bearer token required. Returns `{ "user": { … } }`. Error: `401 unauthorized`.

## Errors

Every error has the shape `{ "error": "Human-readable message", "code": "machine_code" }`. Apps should branch on `code` and show `error`.

## CORS

Native mobile requests don't use CORS. The Electron renderer must be served from a custom protocol (`app://agentverse` by default) and that origin listed in `API_ALLOWED_ORIGINS`. Don't load the renderer from `file://`.

## Adding endpoints

1. Add the zod schema and response type to `packages/shared/src/api/`.
2. Create `src/app/api/v1/<name>/route.ts`, export `OPTIONS = apiPreflight`, call `authenticate(request)`, and respond with `apiJson` / `apiError` from `src/lib/api/http.ts`.
3. Never change an existing response shape in a breaking way: add fields, or add `/api/v2`.
