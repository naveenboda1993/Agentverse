# AgentVerse mobile app

Expo (React Native) app for **Android, iPhone, iPad and Android tablets**.

It has **no sign-in**. It shows public AgentVerse content and sends enquiries:

| Tab | What it shows | API |
| --- | --- | --- |
| Home | Company details, quick call / WhatsApp / email, services, latest posts, location | `GET /api/v1/home` |
| Services | All services → detail page with "Enquire about this service" | `GET /api/v1/services`, `/services/:slug` |
| Blog | Posts with infinite scroll → full article | `GET /api/v1/posts`, `/posts/:slug` |
| Contact us | Enquiry form | `POST /api/v1/contact` |

Enquiries are saved in the same `contact_submissions` table as the website form and appear in **Admin → Leads** with a "Mobile app" badge. Sign-in exists only on the website and the desktop app. File uploads exist only on the website.

Also included:

- **Push notifications** sent from Admin → Mobile & Desktop Apps. Tapping one opens the blog post, service or tab in the app. The device registers anonymously (`POST /api/v1/devices`).
- **Over-the-air updates** with EAS Update (`expo-updates`), so JavaScript changes reach phones without a store review.
- **Version check** on launch (`GET /api/v1/config`): "Update required" below the minimum version, "Update available" below the latest.

Setup (Expo project, Firebase/APNs credentials) and releases: [docs/APP_RELEASES.md](../../docs/APP_RELEASES.md).

## Run it (on your development machine)

```bash
cd apps/mobile
npm install
npx expo install --fix   # aligns native packages with the installed Expo SDK
npx expo start           # scan the QR code with Expo Go, or press a / i
```

By default the app talks to `https://agentverseai.in`. To use another server (for example staging or your PC), set it before starting:

```bash
EXPO_PUBLIC_API_URL=https://staging.agentverseai.in npx expo start
```

The versions in `package.json` target Expo SDK 54. If a newer SDK is current when you install, run `npx expo install expo@latest` and then `npx expo install --fix`.

## Build for the stores

Uses EAS Build (Expo's cloud build service; no Mac needed for iOS):

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android   # .aab for Google Play
eas build --platform ios       # for the App Store (needs an Apple Developer account)
```

- Store builds and submissions can also run from GitHub: Actions → **Mobile app** (needs the `EXPO_TOKEN` secret). Profiles are in `eas.json`.
- Bundle ID / package name: `in.agentverseai.app` (change in `app.json` before the first store upload; it can't change later).
- Icons (from `logos/agentverse-a-logo-source.png`): `assets/icon.png` 1024×1024 store icon, `adaptive-icon.png` Android adaptive foreground (white background), `splash-icon.png` splash, `notification-icon.png` white-on-transparent Android notification icon, `logo.png` in-app logo.

## Code layout

```
app/                 Expo Router screens
  (tabs)/            Home, Services, Blog, Contact us
  services/[slug]    Service detail
  blog/[slug]        Article
src/
  api.ts             API client (no auth)
  push.ts            Push registration and notification taps
  version.ts         App version + comparison
  components/UpdateGate.tsx  Update required / available
  useApi.ts          Loading / error / pull-to-refresh hook
  html.ts            Builds the article page (Markdown → HTML)
  components/        UI pieces and the WebView article renderer
  theme.ts           Brand colours (same as the website)
```

Types come from `packages/shared` (`@agentverse/shared`) as **type-only imports**, so nothing from the web project is bundled into the app.
