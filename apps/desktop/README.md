# AgentVerse desktop app

Electron app for **Windows, macOS and Linux** (AppImage for any distribution, plus `.deb` and `.rpm`).

## What it includes

The app is a secure window around the live website (`https://agentverseai.in`), so **every web feature is in the desktop app**, and new website features appear without an app update:

- Public site: home, services, industries, case studies, blog, careers, FAQ, contact form.
- LMS: courses, lessons, **My learning** dashboard, assignments, certificates (download and print).
- CMS admin panel: blog, pages, services, industries, courses, careers, leads, settings.
- **Sign-in** uses the website's own login (learner and staff). The session is stored in the app's own persistent profile, so users stay signed in after restarting.

Desktop extras:

| Feature | Details |
| --- | --- |
| Menus and shortcuts | Go menu (Home, Services, Blog, Courses, My learning, Admin…), Back / Forward, Reload, Zoom, Full screen, Print, Copy page link, Open in browser |
| Right-click menu | Spelling suggestions, cut / copy / paste, open or copy links |
| Remembers the window | Size, position, maximised state and zoom |
| Offline page | Friendly "You're offline" screen with Try again (also retries automatically when the connection returns) |
| Deep links | `agentverse://courses`, `agentverse://blog/<slug>` open that page in the app |
| External links | YouTube, LinkedIn, WhatsApp, `mailto:` and `tel:` open in the default browser or app |
| Downloads | Normal "Save as" dialog |
| Auto-updates | Checks on launch and every 6 hours; Help → Check for updates |
| Single instance | Opening the app again focuses the existing window |
| Notifications | Announcements sent from Admin → Mobile & Desktop Apps appear as system notifications (checked every 15 minutes); clicking opens the page |
| Version check | Below the minimum version set in the admin panel, the app asks the user to download the update |

### Uploads happen in the browser only

File uploads are **not** available in the desktop app. When someone clicks a file field, drops a file, or pastes an image, the app cancels it and offers **Open in browser**, which opens the same page in their default browser to upload there (they may need to sign in in the browser once). This covers the media library, blog and course images, course resources, job applications (resume) and assignment submissions.

The app adds `AgentVerseDesktop/<version>` to its user agent. The website uses it to show a "File uploads open in your web browser" notice with an **Open in browser** button next to upload fields (`src/components/DesktopUploadNotice.tsx`).

### Security

- `contextIsolation`, `sandbox`, no Node.js in pages, `<webview>` disabled.
- Only the website's own address loads inside the app; every other site opens in the browser.
- The preload script exposes nothing to the website. It only blocks file pickers.
- Only clipboard-write and full-screen permissions are granted, and only to the website. Camera, microphone, location and notifications are refused.

## Build

Builds run on GitHub Actions (`.github/workflows/desktop.yml`) for all three systems:

- **Actions → Desktop app → Run workflow**, or push a tag: `git tag desktop-v1.0.0 && git push origin desktop-v1.0.0`.
- Download the installers from the run's **Artifacts**.
- Pull requests that change `apps/desktop` only type-check and compile.
- A tag push also creates a **draft GitHub Release** with all installers. Full release steps: [docs/APP_RELEASES.md](../../docs/APP_RELEASES.md).

On your own computer (each system builds its own installers; macOS builds need a Mac):

```bash
cd apps/desktop
npm install
npm start            # run from source against the live site
npm run dist         # installers in apps/desktop/release/
```

To point the app at another server (staging or local):

```bash
AGENTVERSE_URL=https://staging.agentverseai.in npm start
```

## Before the first public release

1. **Icon.** `assets/icon.png` is the 256×256 website logo, used for Windows and Linux. macOS needs at least 512×512, so the Mac build uses the default Electron icon for now. Replace `assets/icon.png` with a **1024×1024 PNG**, then add `"icon": "assets/icon.png"` under `build.mac` in `package.json`.
2. **Code signing (recommended).** Unsigned apps show warnings (Windows SmartScreen, macOS Gatekeeper), and macOS auto-updates only work for signed apps. Add these repository secrets and the workflow signs automatically:
   - Windows / macOS certificate: `CSC_LINK` (base64 `.p12`/`.pfx`), `CSC_KEY_PASSWORD`.
   - macOS notarisation: `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`, then add `"notarize": true` under `build.mac` in `package.json`.
3. **Version.** Bump `version` in `package.json` for every release; auto-update compares this number.

## Hosting updates on Hostinger

Auto-update reads from `https://agentverseai.in/downloads/desktop/` (the `publish` URL in `package.json`). After a build, upload these files from the artifacts into `public/downloads/desktop/` (or that folder on the server):

| System | Files |
| --- | --- |
| Windows | `AgentVerse-<version>-win-setup.exe` (one installer for x64 and ARM), `.exe.blockmap`, `latest.yml` |
| macOS | `AgentVerse-<version>-mac-*.zip`, `*.zip.blockmap`, `*.dmg`, `latest-mac.yml` |
| Linux | `AgentVerse-<version>-linux-*.AppImage`, `.deb`, `.rpm`, `latest-linux.yml`, `latest-linux-arm64.yml` |

Upload the installers first and the `latest*.yml` files last, so no app sees a release before its files exist. The website download page `/download` links these files.

## Code layout

```
src/
  main.ts          Window, single instance, deep links, navigation rules, permissions, upload dialog
  preload.ts       Blocks file pickers / drops / pastes (exposes nothing to the page)
  menu.ts          Application menu and right-click menu
  updater.ts       electron-updater (packaged builds only)
  notifications.ts Native notifications from /api/v1/notifications, minimum-version check
  windowState.ts   Remembers size, position and zoom
  config.ts        Website URL, Go-menu links, URL helpers
renderer/
  offline.html     Offline screen
assets/icon.png    App icon
build/             macOS entitlements
```
