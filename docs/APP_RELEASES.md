# App notifications, updates and store releases

Covers the mobile app (`apps/mobile`, Expo) and the desktop app (`apps/desktop`, Electron).

## One-time setup

1. **Database.** Apply `database/mobile_push_releases.sql` from **Database Setup** (`/setup`). It creates `app_devices`, `app_notifications` and `app_config`. Until then, Admin → Mobile & Desktop Apps shows a reminder and the apps work without notifications.
2. **Expo project** (for mobile push and over-the-air updates), on your computer:
   ```bash
   cd apps/mobile
   npm install -g eas-cli
   eas login
   eas init               # adds extra.eas.projectId to app.json (push needs it)
   eas update:configure   # adds updates.url to app.json
   ```
   Commit the `app.json` changes.
3. **Push credentials.**
   - Android: create a Firebase project, add the Android app `in.agentverseai.app`, then upload the FCM V1 service-account key in expo.dev → Project → Credentials → Android. Download `google-services.json` into `apps/mobile/` and add `"googleServicesFile": "./google-services.json"` under `android` in `app.json`.
   - iOS: `eas credentials` (or the first `eas build --platform ios`) creates the APNs key automatically with an Apple Developer account.
   - Optional: if you enable "Enhanced push security" in Expo, set `EXPO_ACCESS_TOKEN` on the server.
4. **GitHub secrets:** `EXPO_TOKEN` for the Mobile app workflow. Signing secrets for the desktop are listed in `apps/desktop/README.md`.

## Sending a notification

Admin → **Mobile & Desktop Apps** (admins and editors):

- **Title** (80 characters), **message** (240), optional **page** to open (`/blog/my-post`, `/services/ai-agents`, `/courses`…), and **audience** (mobile and desktop, mobile only, desktop only).
- **Mobile:** delivered immediately through Expo push (Android and iOS). Tapping opens that blog post / service / tab inside the app; other pages open in the browser. Phones that uninstalled the app are switched off automatically.
- **Desktop:** the app checks `GET /api/v1/notifications` every 15 minutes and shows a system notification; clicking opens the page in the app.
- History shows how many phones received each one. Sending is limited to 5 per user per 10 minutes, and every send is in the Audit Log.

## Updates

| App | How updates reach users |
| --- | --- |
| Mobile, JavaScript-only changes | **EAS Update** (over the air, no store review): Actions → Mobile app → `update`, or `npm run update` in `apps/mobile`. Installed apps download it on launch and use it from the next start. |
| Mobile, native changes or new SDK | New store build (below). Bump `version` in `apps/mobile/app.json`. |
| Desktop | `electron-updater` from `agentverseai.in/downloads/desktop` (see `apps/desktop/README.md`). |

**Version gate:** Admin → Mobile & Desktop Apps → *App versions and store links* (admins only), served by `GET /api/v1/config`:

- Below **minimum version** → the app shows **Update required** with a button to the store or download page.
- Below **latest version** → one dismissible **Update available** prompt (mobile).
- Raise these only after the new version is live in the store, or users will be locked out.

## Download page

`/download` (linked in the footer and in the sitemap) shows the Google Play and App Store buttons and the desktop installers for Windows, macOS and Linux. Links come from Admin → Mobile & Desktop Apps: the store links, and the desktop download URL plus the **latest version**, which together give the installer file names (`AgentVerse-<version>-win-setup.exe` …). Each platform shows **Coming soon** until you tick **Available for download**: tick it only after the app is live in the store, or, for desktop, after that version’s installers are uploaded.

Inside the desktop app, upload fields on the website show "File uploads open in your web browser" with an **Open in browser** button.

## Store releases

### Mobile (Google Play and App Store)

1. Bump `version` in `apps/mobile/app.json` (build numbers are managed by EAS: `appVersionSource: remote`).
2. Actions → **Mobile app** → Run workflow → `build-and-submit` (or `build`, then `eas submit`).
3. First release only:
   - Google Play: create the app in Play Console and upload the first `.aab` by hand. Then create a service-account key for EAS Submit (`eas credentials`). Submissions go to the **internal** track as a draft (`eas.json`); promote them in Play Console.
   - App Store: create the app in App Store Connect. EAS Submit uploads to TestFlight; submit for review from App Store Connect.
4. When it's live, update the store links and versions in Admin → Mobile & Desktop Apps.

Before the first store upload, replace `apps/mobile/assets/icon.png` with a 1024×1024 icon. Android notification icons must be a **white-on-transparent** PNG: add one and point the `expo-notifications` plugin `icon` in `app.json` at it.

### Desktop (Windows, macOS, Linux)

1. Bump `version` in `apps/desktop/package.json`.
2. `git tag desktop-v1.2.0 && git push origin desktop-v1.2.0`.
3. The Desktop app workflow builds all platforms and creates a **draft GitHub Release** with every installer. Publish it when ready.
4. Upload the same files to `agentverseai.in/downloads/desktop/`, installers first and `latest*.yml` last. Installed apps then update themselves.
5. Optional: Microsoft Store (MSIX via electron-builder `appx` target), Mac App Store (`mas` target) and Snap Store (`snap` target) need their own developer accounts. They are not set up yet.
