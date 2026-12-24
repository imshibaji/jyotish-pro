# JyotishPro (`v1.1.78`) — App Setup, Launching & Developer Guide

Vedic Astrology (Parashari), KP (Krishnamurti Paddhati), Numerology (Lo Shu & Vedic), Matchmaking, PDF Book Maker (with background Pause/Resume/Stop), **AI Self-Testing & Bug Fix Scanner (`BN · HI · EN`)**, and **Personalized Astro-GPT** powered by **Electron 35**, **Vite 6**, **React 18**, **Tailwind CSS v4**, **Express 5**, **Knex.js (`sql.js`)**, and **Swiss Ephemeris (`sweph`)**.

---

## 1. Prerequisites

- **Node.js**: `>= 22.12.0` (required by `@electron/rebuild` and configured in `package.json` `engines.node` and CI)
- **npm**: `>= 9` (lockfile synced via `package-lock.json`)
- **Optional**: Docker & Docker Compose (for containerized web deployment)

---

## 2. First-Time Setup & Database Initialization

```bash
# 1. Clone the repository and enter the project folder
git clone https://github.com/imshibaji/jyotish-pro.git
cd jyotish-pro

# 2. Install dependencies (uses @peculiar/json-schema override 1.1.12)
npm install

# 3. (Optional) Run Knex migrations & seeders manually
# Note: The Express backend automatically runs migrations and seeds on startup.
npm run db:migrate
npm run db:seed
```

### Default Admin Credentials
- **Access**: Click **Admin Login** in the app footer, or open `/admin` in Web mode.
- **Username**: `admin` (override via `JYOTISH_ADMIN_USER`)
- **Password**: `adminpass` (override via `JYOTISH_ADMIN_PASS` or `server/adminConfig.js`)

---

## 3. Launching the App (All Modes)

### A. Desktop Development Mode (Electron + Vite HMR + Express API)
Starts Vite on `http://127.0.0.1:5173`, sets `JYOTISH_PORT=3456`, waits until Vite responds, and launches Electron automatically:
```bash
npm run dev
```
- Override backend API port if `3456` is occupied:
  ```bash
  JYOTISH_PORT=4000 npm run dev
  ```

### B. Web Application Mode (Production Build + Express Server)
Builds `dist/` and starts the unified Express server serving the React UI, REST API, `/admin` SPA routes, `/api/astro-gpt`, SEO/LLM endpoints (`/llms.txt`, `/sitemap.xml`), and HTTP `/mcp`:
```bash
npm run start:web
# Opens at http://localhost:3456 (override with PORT env var)
```
- Start server only (when `dist/` is already built):
  ```bash
  npm run server
  ```

### C. Electron Desktop Production Mode
```bash
npm run build
npm start
```

### D. Build Desktop Installers (Windows / Linux / macOS)
```bash
npm run dist
# Outputs installers (.exe, .AppImage, .deb, .dmg, .zip) into release/
```

### E. Docker Web Deployment (Recommended for Hosting)
```bash
# Build and launch with persistent SQLite volume (jyotish_data -> /data)
docker compose up -d --build

# View live logs
docker compose logs -f

# Stop container
docker compose down

# Run on a custom host port
PORT=8080 docker compose up -d --build
```

### F. MCP Server (AI Tool Integration)
```bash
npm run mcp
# Or via HTTP when Developer API server is active: http://127.0.0.1:3457/mcp
```

---

## 4. Direct URL Routes (SPA Client-Side Routing)

Both frontend modules and Admin Dashboard sections support direct browser URLs via client-side routing (`src/utils/routes.js`, no SSR required):

- **Frontend highlights**: `/`, `/vedic/chart`, `/vedic/varga`, `/vedic/extra`, `/vedic/ashtakavarga`, `/vedic/houses`, `/vedic/planets`, `/vedic/dasha`, `/vedic/transit`, `/vedic/predict`, `/vedic/ask`, `/kp/chart`, `/kp/significators`, `/kp/dasha`, `/kp/predict`, `/kp/horary`, `/numerology`, `/numerology/name`, `/numerology/match`, `/matchmaking`, `/transits`, `/consultation`, `/ai-astrologer`
- **Admin Dashboard sections**: `/admin` (`/admin/overview`), `/admin/pages`, `/admin/predictions`, `/admin/pdf`, `/admin/backup`, `/admin/settings`, `/admin/developer`, `/admin/bugs`, `/admin/scanner`, `/admin/analytics`, `/admin/users`

---

## 5. Testing, Build Verification & DB Health

```bash
# 1. Run complete backend & integrity test suite (6 suites)
npm test

# 2. Run Electron headless UI E2E test (Linux xvfb)
npm run test:ui

# 3. Database migration status / rollback
node server/db/cli.js status
node server/db/cli.js rollback

# 4. Verify running web server health endpoint
curl http://127.0.0.1:3456/health
```

`npm test` runs sequentially:
- `node test/e2e-integrity.test.js`
- `node test/kp-subtable.test.js`
- `node test/kp-chart.test.js`
- `node test/kp-timing.test.js`
- `node test/kp-horary.test.js`
- `node test/numerology-match.test.js`

---

## 6. Version Highlights (`v1.0.83 – v1.1.78`)

| Version | Key Updates |
|---|---|
| **`v1.1.78`** | **Clean `/kundali` URL:** Simplified the Kundali page route to strictly `/kundali` (without appending native name or ID slugs), keeping all navigation, Home (`/`) logo reset, and View Kundali header highlighting working cleanly. |
| **`v1.1.77`** | **Isolated Home vs. Kundali Live Transit Clock:** Added `forceGeneric` prop and separate React key (`key="home-transit"`) to `LiveTransitTimeline` on the Home page (`/`), ensuring the Home page always displays the default 12-Rashi Live Animated Transit Clock without ever mixing in or leaking an open Kundali's native chart data. The Kundali-specific Live Transit Clock remains strictly inside the Kundali page under **Primary**. |
| **`v1.1.76`** | **Website-style Kundali URL routing & Header navigation:** Opening any Kundali (new or from Saved Kundalis) now navigates to a dedicated `/kundali/<name-id>` URL with deep-link reload and Back/Forward support. Clicking the app logo returns cleanly to the Home page (`/`). Replaced the `12-Rashi Transit` header toggle with a dedicated **View Kundali** (`কুণ্ডলী দেখুন`) button that stays highlighted whenever the Kundali page is active (matching Consultation styling) and lets users jump straight back to `/kundali/<slug>`. |
| **`v1.1.75`** | **Platform-scoped API URL & accurate transit error messaging:** Scoped `VITE_API_BASE_URL` strictly to native mobile (Capacitor) builds — Web and Desktop (Electron) always connect directly to their own local/same-origin `/api` server with no default URL needed. Added `vars.VITE_API_BASE_URL` fallback alongside `secrets.VITE_API_BASE_URL` (plus empty-URL build warnings) in GitHub Actions mobile jobs. Updated `AppContext` cache fallback messages to distinguish missing mobile `VITE_API_BASE_URL`, true browser offline state, and server-unreachable errors. |
| **`v1.1.74`** | **CRITICAL FIX:** Updated `Content-Security-Policy` in `index.html` (`connect-src 'self' https: http: wss: ws: ...`) so external HTTPS fetches (`VITE_API_BASE_URL`, transit/horoscope, Open-Meteo & Nominatim geocoding, and GitHub Releases auto-updater) are no longer blocked with `Failed to fetch` on Android, iOS, Web, and Desktop. |
| **`v1.1.73`** | Fixed `Could not search: Failed to fetch` in `PlaceSearchField.jsx` (online-only mode, keeping `v1.1.65` architecture & `VITE_API_BASE_URL` env var) with isolated `try/catch` fallbacks to Open-Meteo & OpenStreetMap Nominatim HTTPS geocoding APIs. |
| **`v1.1.72`** | Rolled back the codebase to the exact clean **`v1.1.65`** state (restoring normal Web, Desktop & Mobile connectivity, Place Search, `Header.jsx`, `AdminSettingsManager.jsx`, `capacitor.config.json`, and CI workflows — removing experimental `v1.1.66–v1.1.71` local/nodejs-mobile changes). |
| **`v1.1.65`** | Fixed `Unexpected token '<', "<!doctype "... is not valid JSON` on mobile by adding safe content-type JSON parsing in `src/api/client.js`, routing core `/api/*` fetches through `apiUrl()`, and upgrading mobile `UpdateBanner` with periodic/foreground GitHub Release checks, OS notification support, and one-time Android APK auto-download prompt. |
| **`v1.1.64`** | Fixed app header (`position: fixed`) with safe-area top blending and automatic height spacer in `Header.jsx`, plus `overflow-x: clip` in `index.css`/`App.jsx`, so the header stays locked while page content scrolls smoothly on mobile and desktop. |
| **`v1.1.63`** | Switched `.github/workflows/release.yml` and `mobile-release.yml` to **parallel builds** across Windows, Linux, macOS, Android, and iOS simultaneously (all running right after `test`), while preserving partial/best-effort GitHub Release publishing with only the successfully built artifacts. |
| **`v1.1.62`** | Enabled partial/best-effort GitHub Release publishing in `.github/workflows/release.yml` and `mobile-release.yml`: if any OS build (e.g., macOS or Windows) fails, sequential builds continue and all successfully compiled installers/APKs/zips are still published with a per-platform status summary. |
| **`v1.1.61`** | Unified CI/CD in `.github/workflows/release.yml` into a strict sequential pipeline (`test` → Desktop → Android → iOS → GitHub Release) publishing all Desktop + Mobile (`*.apk`, `jyotish-pro-ios-simulator.zip`) downloads on every `main` and `v*` push; converted `mobile-release.yml` to manual-only (`workflow_dispatch`). |
| **`v1.1.60`** | Auto-detected and regenerated `ios/` in `.github/workflows/mobile-release.yml` when `SceneDelegateProxy` (Capacitor 8+/9+) is present, fixing `cannot find 'SceneDelegateProxy' in scope` under pinned Capacitor v7. |
| **`v1.1.59`** | Set `ARCHS=arm64` and `ONLY_ACTIVE_ARCH=YES` for iOS Simulator builds in `.github/workflows/mobile-release.yml` to skip failing `x86_64` `SceneDelegate.swift` compilation on Xcode 26.6, and added filtered `error:` summary output on failure. |
| **`v1.1.58`** | Pinned Capacitor to stable **`@capacitor/*@7`** in `.github/workflows/mobile-release.yml` (both Android & iOS jobs) to fix Xcode SPM error `no versions of 'capacitor-swift-pm' match the requirement 9.2.0`. |
| **`v1.1.57`** | Fixed GitHub Actions iOS artifact step (`No such file or directory` for `Debug-iphonesimulator`) by adding `set -euo pipefail`, `-destination 'generic/platform=iOS Simulator'`, explicit `CONFIGURATION_BUILD_DIR`, and dynamic `App.app` lookup in `.github/workflows/mobile-release.yml`. |
| **`v1.1.56`** | Fixed GitHub Actions Android build error `Warning: Failed to find package 'tools'` by replacing `android-actions/setup-android@v3` with direct pre-installed SDK license acceptance in `.github/workflows/mobile-release.yml`. |
| **`v1.1.55`** | Enabled automatic **Android APK & iOS builds on every push to `main`** inside `.github/workflows/mobile-release.yml` (keeps GitHub Release attachment scoped to `v*` tags). |
| **`v1.1.54`** | Added **GitHub Actions cloud mobile build workflow** (`.github/workflows/mobile-release.yml`) to build **Android APK** (`ubuntu-latest`, auto-attached to GitHub Releases on `v*` tags) and **iOS Simulator bundle** (`macos-latest`, unsigned) automatically, plus Section 12 in **`MOBILE_APP_GUIDE.md`**. |
| **`v1.1.53`** | Added **automatic GitHub Releases update checker** for Mobile (Capacitor) & Web inside `UpdateBanner` (`src/App.jsx`): automatically compares the latest GitHub Release tag against `APP_META.version` and offers one-tap direct `.apk` download without affecting Electron's `electron-updater`. Documented release workflow & OTA options in **`MOBILE_APP_GUIDE.md`** (Section 11). |
| **`v1.1.52`** | Blended mobile status bar & navigation bar seamlessly with active Light/Dark theme (`#fbf5e6` / `#1d160b`): added `viewport-fit=cover`, dynamic `<meta name="theme-color">` syncing in `index.html` & `ThemeContext.jsx`, `env(safe-area-inset-*)` padding in `src/index.css`, and Capacitor `StatusBar` plugin config in `capacitor.config.json`. |
| **`v1.1.51`** | Generated custom Capacitor mobile app icon & splash screen assets in `assets/` (`icon-only.png`, adaptive `icon-foreground.png`/`icon-background.png`, `splash.png`, `splash-dark.png`) from `build/icon.png`; added `mobile:assets` script in `package.json` and Section 10 in **`MOBILE_APP_GUIDE.md`**. |
| **`v1.1.50`** | Added **`error: invalid source release: 21`** (`:capacitor-android:compileDebugJavaWithJavac`) root-cause & JDK 21 fix instructions to **`MOBILE_APP_GUIDE.md`** (updated prerequisites & Section 8.1 Gradle troubleshooting matrix for Capacitor + Gradle 8.14.3). |
| **`v1.1.49`** | Expanded **`MOBILE_APP_GUIDE.md`** with a comprehensive system-wise **Installation & Deployment Quick-Fix Playbook** covering Android Studio/Gradle (including `gradle-8.14.3-all.zip` timeout fixes), APK/AAB & Play Store errors, iOS/Xcode/CocoaPods & App Store errors, Windows/macOS/Linux host OS issues, Runtime/Networking/Offline fixes, and a 10-point pre-deployment checklist. |
| **`v1.1.48`** | Added **Lahiri / KP (Krishnamurti) Ayanamsa** toggle to `LiveTransitTimeline.jsx` (`KP = Lahiri − 0.10055°`) with real-time **Sign Lord → Star Lord → Sub Lord** calculation (Vimshottari 120-year proportions) and live **KP Transit Verdict** predictions in pure `en`/`bn`/`hi`. |
| **`v1.1.47`** | Fixed false `No internet connection` popup / stale cached transit fallback in `src/context/AppContext.jsx`: app now always attempts a live fetch for Kundali, Transits, KP, and Numerology before falling back to cache, verifies the browser `offline` event with a quick `/api/horoscope` probe, and surfaces real server errors instead of mislabeling them as offline. |
| **`v1.1.46`** | Added optional standalone mobile app support (**Android APK/AAB & iOS via Capacitor**) sharing the exact same `dist/` UI with zero duplication: `capacitor.config.json`, `.env.mobile.example`, `VITE_API_BASE_URL` support in `src/api/client.js`, non-invasive `mobile:sync`/`mobile:android`/`mobile:ios` npm scripts, and complete troubleshooting guide in **`MOBILE_APP_GUIDE.md`**. |
| **`v1.1.45`** | Removed the sweeping second-hand needle from `LiveTransitTimeline.jsx` while keeping all outer planets, BCE/CE jump, and green favorability trend graph; fixed mobile horizontal overflow across the Birth Details form (`Sidebar.jsx`), `PlaceSearchField.jsx` (`min-w-0 flex-1`), `App.jsx` (`grid-cols-1`, `overflow-x-hidden`), and `LiveTransitTimeline.jsx` planet/layout grids. |
| **`v1.1.44`** | Upgraded `LiveTransitTimeline.jsx` with outer planets (**Uranus, Neptune, Pluto**) including orbital rings, retrograde status, and house-based trilingual astrological interpretations; switched ephemeris to **Julian Day (JD)** math with a **Historical / Future Date Jump bar (`BCE` / `CE`)** supporting years like `3000 BCE` and `1700 CE` with full Nakshatra & Pada readouts; and added a clickable **Live Favorability Trend Graph** highlighting favorable periods in green (`≥60%`) synced to the slider cursor. |
| **`v1.1.43`** | Fixed `ModeTabs.jsx` ordering so **Primary (`প্রাথমিক`)** always appears right before Vedic Astrology even with legacy saved `modeMenu` configs; redesigned mode tabs with clean 2-line stacked responsive buttons; removed redundant single-item `Live Transit Timeline` sub-tab bar for Primary mode; updated timeline animation speeds to **`0.25×`–`2×`** (removed `4×`) with calmer motion; added 60-second clock bezel ticks, sweeping live second hand, center `HH:MM:SS` readout, and optional server time sync (`/api/horoscope`). |
| **`v1.1.42`** | Added **Primary (`প্রাথমিক` / `प्राथमिक`)** mode tab right before Vedic Astrology (Parashari) and a new animated **`LiveTransitTimeline.jsx`** wheel with interactive timeline slider (`±30 Days` to `±12 Years`), Play/Pause animation (`1×`/`2×`/`4×`), live favorability score, Sade Sati/Dhaiya alerts, and real-time transit predictions. Works both on initial app open (with selectable Rashi) and overlaid on a native's birth chart (Moon/Lagna anchor + natal planet markers), 100% pure trilingual (`en`/`bn`/`hi`). |
| **`v1.1.41`** | Removed collapsible `<details>` wrapper in Vedic `TransitTab.jsx` so per-planet transit results display directly; eliminated all mixed-language leaks on hover/popovers (`NorthChart.jsx` `Good দিক` → pure `Good Points` / `शुभ पक्ष` / `ভালো দিক`, `NumeroMainTab.jsx` `NUM_QUICK_INFO` trilingual object) and added 28 missing `tr()` keys to `src/locales/en.js` and `src/locales/hi.js` (0 leaked Bengali strings in EN/HI). |
| **`v1.1.40`** | Fixed end-to-end i18n switching (`en` base → `bn` / `hi`): removed 4-word cutoff & added `WeakMap` cache in `src/utils/i18n.js`, standardized all default fallbacks to `en` (`index.html`, `I18nContext.jsx`, `chartCache.js`, `ageTimeline.js`, `AppContext.jsx`, `server/server.js`, `server/ssrTutorials.js`), corrected 25 corrupted Bengali single-word mappings in `server/locales/bn.js`, and localized `NorthChart.jsx`, `AskTab.jsx`, `KpPredictTab.jsx`, `NumeroMainTab.jsx`, and `Sidebar.jsx`. |
| **`v1.1.39`** | Added DOB-based `src/utils/ageTimeline.js` across Astro-GPT Chat, Vedic `AskTab`, KP `KpPredictTab`, and PDF Book Maker (`Current Age` profile row + color-coded `Past → Present → Future` Age-Wise Life Prediction Roadmap table + AI age context). |
| **`v1.1.38`** | Token-optimized `aiScriptGate.js` & `aiProviders.js`: compact 1-line `[LANG:bn/hi]` directive, zero-token local glossary pre-pass, and paragraph-level selective rewriting (`<<<P_n>>>` markers) plus optional `rewriteModel` support. |
| **`v1.1.37`** | Added global `src/utils/aiScriptGate.js` Script Gate & Editor Rewriter pipeline inside `sendAiChatRequest` (`aiProviders.js`) so ALL AI chats, Vedic/KP Q&A, and PDF books strictly enforce pure Bengali/Hindi script and auto-rewrite mixed-script leaks. |
| **`v1.1.36`** | Fully localized remaining English words/phrases inside Bengali PDF rule-based cards, summaries, remedies (`মন্ত্র`, `দান`, `অনুশীলন`), and nakshatra badges, and fixed `["house", "জমি"]` → `["house", "ভাব"]` in `server/locales/bn.js`. |
| **`v1.1.35`** | Fixed Electron Desktop PDF popup blocker (`setWindowOpenHandler` + direct `save-html-as-pdf` IPC saver), stripped leaked English LLM `<think>`/reasoning blocks & stray foreign scripts in `sanitizeAiProse`, and fixed Bengali `<mark>` highlight suffix splitting (`রাজযোগের`, `মহাদশার`). |
| **`v1.1.34`** | Added reusable `AiAnswerCard` & `AiStatusPill` UI to Vedic (`AskTab`) and KP (`KpPredictTab`) Q&A when an LLM provider is active, plus fixed blank `MarkdownView` (`content` vs `text`) bug in `AskTab.jsx`. |
| **`v1.1.33`** | Made CI lockfile cleanup Windows PowerShell compatible (`fs.rmSync`), fixed macOS `CSC_LINK: ""` signing failure in `.github/workflows/release.yml`, and guarded `verifyPassword()` byte-length check in `server/tutorialDb.js`. |
| **`v1.1.32`** | Fixed `@hapi/tlds@1.1.13` HTTP 404 via `"overrides": { "@hapi/tlds": "1.1.6" }`, updated `package-lock.json` integrity, and updated CI to regenerate lockfile cleanly (`rm -f package-lock.json && npm install --no-audit --no-fund`). |
| **`v1.1.31`** | Fixed CI build by overriding `@peculiar/json-schema` to `1.1.12`, updated `engines.node` to `>=22.12.0`, and aligned `.github/workflows/release.yml` to Node `22` with `npm install --no-audit --no-fund`. |
| **`v1.1.30`** | Completed SPA client-side URL routing in `src/utils/routes.js` across 24 frontend routes and 12 admin routes with bidirectional `pushState`/`popstate` sync. |
| **`v1.1.27 – v1.1.29`** | Built **AI Self-Testing & Bug Fix Scanner** (`server/selfScanner.js`, `AdminBugScanner.jsx`) with 3-language (`BN`/`HI`/`EN`) DB + UI locale scanning, full trilingual scanner UI, color-coded Diff Preview Modal, and persistent AI selection. |
| **`v1.1.25 – v1.1.26`** | Added `AbortSignal` cancellation and singleton background job store (`src/utils/pdfJobStore.js`) with **Pause / Resume / Stop** controls and live Admin sidebar progress card. |
| **`v1.1.22 – v1.1.24`** | Added `sanitizeAiProse`, full Markdown-to-HTML renderer (tables, fenced code, strikethrough, links, `+` bullets, print highlights), and Vite `manualChunks` bundle splitting. |
| **`v1.1.1 – v1.1.21`** | Added Live Web Search grounding (`server/webSearch.js`), expanded `prediction_rules` to **398 zero-blank trilingual rules**, interactive House/Lo-Shu popups (`❓`), PDF book templates & history library, and Gemini-style `AiThinkingPanel`. |
| **`v1.0.105 – v1.0.107`** | Added offline-capable Astro-GPT Knowledge Engine (`server/astroKnowledge.js`), floating `QuickAstroChat.jsx`, simplified Knex SQLite schema to 12 core tables, and removed legacy Tutorials module. |
| **`v1.0.83 – v1.0.104`** | Migrated DB layer to **Knex.js (`sql.js`)**, SMTP mailer, SQLite Bug Tracker, Frontend Auth, Password Reset modal, Trilingual PDF Book Maker, and Device/Usage analytics. |

---

## 7. Project Structure

- `main.js` / `preload.js` — Electron main process & context-isolated IPC bridge (`window.desktop`)
- `scripts/dev.js` — Development launcher (Vite HMR + API port wiring + Electron)
- `server/server.js` — Express 5 REST API (`/api/ask`, `/api/astro-gpt`, `/api/life-report`, `/api/kp/*`, `/api/numerology*`, `/api/web-search`, `/api/admin/*`)
- `server/selfScanner.js` — AI Self-Testing & 3-language (`BN`/`HI`/`EN`) Bug Fix Scanner engine
- `server/webSearch.js` — Privacy-stripped live web search proxy (DuckDuckGo, Tavily, Serper, Brave)
- `server/astroKnowledge.js` — Trilingual deterministic Vedic + KP Knowledge Engine
- `server/db/` — Knex.js configuration, `sql.js` adapter, migrations (`001_initial_schema.js`), and seeders (`001_initial_seed.js`)
- `src/utils/routes.js` — Client-side SPA route maps for all frontend & admin modules
- `src/utils/pdfJobStore.js` — Singleton background PDF generation store (Pause / Resume / Stop)
- `src/components/ai/` — `QuickAstroChat.jsx`, `AiChatView.jsx`, `AiThinkingPanel.jsx`
- `src/components/admin/` — `AdminDashboard.jsx`, `AdminBugScanner.jsx`, `PredictionRulesManager.jsx`, `PdfBookMaker.jsx`, `AdminAnalyticsManager.jsx`, `AdminUsersManager.jsx`, `AdminSettingsManager.jsx`, `AdminBugsManager.jsx`, `FrontendCmsManager.jsx`
- `src/components/classic/`, `kp/`, `numerology/`, `matchmaking/` — Astrology calculation & UI modules

For full architecture, environment variables, database dialect switching, troubleshooting, and CI/CD release details, see **[`DEVELOPER_GUIDE.md`](./DEVELOPER_GUIDE.md)**.
