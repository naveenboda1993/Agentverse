# App API (`/api/v1`)

The API used by the mobile app (Expo: Android, iOS, tablets) and the desktop app (Electron: Windows, macOS, Linux). It runs inside this Next.js app and uses the same MySQL database as the website.

- Versioned under `/api/v1`, separate from the website's own `/api/*` routes, so the website can change without breaking installed apps.
- Auth uses **Bearer tokens**, not cookies. The website keeps its cookie sessions unchanged.
- Request and response types live in [`packages/shared`](../packages/shared/src) (`@agentverse/shared`) and are shared with the apps.
- **No uploads.** File uploads stay in the website only. Upload routes accept website cookie sessions, never app tokens. Apps show uploaded files by URL and send users to the website (in their browser) to upload.

## Setup

1. Apply `database/mobile_api_schema.sql` (from `/setup`, or with the mysql client). It creates `api_refresh_tokens`.
2. Optional env vars (see [ENV.md](ENV.md)): `API_JWT_SECRET`, `API_ACCESS_TOKEN_MINUTES`, `API_REFRESH_TOKEN_DAYS`, `API_ALLOWED_ORIGINS`.

## Tokens

| Token | Lifetime | Where the app keeps it |
| --- | --- | --- |
| Access token (JWT) | 15 minutes | Memory |
| Refresh token | 30 days, **rotates on every refresh** | Expo SecureStore / Electron `safeStorage` |

- Send `Authorization: Bearer <accessToken>` on every request.
- When a request returns `401`, or shortly before `accessTokenExpiresAt`, call `/auth/refresh` once, store **both** new tokens, and retry.
- Using an old (already-rotated) refresh token signs that login out on every device it reached (`token_reused`). Make sure only one refresh runs at a time.
- Each request re-checks the database, so disabling an account or signing out a device takes effect immediately.

## Endpoints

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
