# Jyotish Pro (`v1.1.78`) — Developer Guide & Documentation

Welcome to the **Jyotish Pro** developer documentation. This guide explains the project architecture, setup and launching workflows across Desktop/Web/Docker/MCP, client-side SPA routing, developer attribution & config, AI/Bug Scanner internals, database management, troubleshooting, and the GitHub Actions release pipeline.

---

## 1. Architecture Overview

| Layer | Technology | Entry / Key Files |
|---|---|---|
| **Desktop Shell** | Electron 35 | `main.js`, `preload.js` |
| **Astrology Engine** | Express 5 + Swiss Ephemeris (`sweph`) | `server/server.js`, `server/functions.js`, `server/kp.js`, `server/rashiTransit.js`, `server/astroKnowledge.js` |
| **Database Layer** | Knex.js 3 + `sql.js` (WASM SQLite) | `knexfile.js`, `server/db/config.js`, `server/db/sqlJsKnexClient.js`, `server/db/migrations/`, `server/db/seeders/` |
| **AI Scanner & Web Search** | Multi-provider LLM + Search Proxy | `server/selfScanner.js`, `server/webSearch.js`, `src/utils/aiProviders.js` |
| **Background PDF Engine** | Singleton Job Store + `AbortController` | `src/utils/pdfJobStore.js`, `src/components/admin/PdfBookMaker.jsx` |
| **MCP Server** | JSON-RPC 2.0 (stdio & HTTP `/mcp`) | `server/mcp.js` |
| **Frontend UI & Router** | Vite 6 + React 18 + Tailwind CSS v4 | `src/App.jsx`, `src/utils/routes.js`, `src/index.css`, `src/context/*`, `src/components/*` |
| **Translations (`BN`/`HI`/`EN`)** | Bengali base + EN/HI pair dictionaries | `src/locales/bn.js`, `src/locales/en.js`, `src/locales/hi.js`, `server/locales/*` |

---

## 2. Customizing Footer, Developer Attribution & Version

All proprietary ownership, developer details, website links, "Powered by" stack, repository link, and version strings are centrally configured in **`src/config/appMeta.js`** and rendered by **`src/components/layout/Footer.jsx`**.

### Step 1: Edit `src/config/appMeta.js`

```js
export const APP_META = {
  appName: 'Jyotish Pro',
  version: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.1.78',
  developerName: 'Shibaji Debnath',
  websiteUrl: 'https://shibajidebnath.com',
  websiteLabel: 'shibajidebnath.com',
  poweredBy: 'Swiss Ephemeris · Electron · React · Tailwind CSS',
  copyrightYear: new Date().getFullYear(),
  githubRepoUrl: 'https://github.com/imshibaji/jyotish-pro',
};
```

- **`developerName`**: Displayed as *"Developed By: ..."* in the footer.
- **`websiteUrl` & `websiteLabel`**: Opens `websiteUrl` safely in the user's system browser via Electron's `shell.openExternal`.
- **`version`**: Automatically synced from `package.json` (`"version"`) via `vite.config.js` (`__APP_VERSION__`).

### Step 2: Update Version & Package Metadata in `package.json`

To bump the version across the footer, Electron binary metadata, integrity tests, and GitHub Release tags, update `"version"` and `"author"` in `package.json`:

```json
{
  "name": "jyotish-pro",
  "version": "1.1.78",
  "author": {
    "name": "Shibaji Debnath",
    "email": "imshibaji@gmail.com"
  },
  "engines": {
    "node": ">=22.12.0"
  },
  "overrides": {
    "@peculiar/json-schema": "1.1.12"
  }
}
```

> **Note:** Always keep `"overrides": { "@peculiar/json-schema": "1.1.12" }` because `1.1.13` returned HTTP 404 from the npm registry.

### Step 3: Customize Footer Styling (`src/components/layout/Footer.jsx`)

`Footer.jsx` uses Tailwind CSS v4 utility classes and the `no-print` class so it is excluded from PDF exports. It translates labels into Bengali, English, and Hindi automatically via `useI18n()`.

---

## 3. App Setup, Local Development & Launching Guide

### Prerequisites
- **Node.js `>= 22.12.0`** (required by `@electron/rebuild@4.2.1` and used in GitHub Actions CI)
- **npm `>= 9`**
- **Optional**: Docker & Docker Compose (for Web hosting), `xvfb` (for headless Linux UI tests)

### Initial Setup

```bash
git clone https://github.com/imshibaji/jyotish-pro.git
cd jyotish-pro
npm install
```

### Environment Variables Reference

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3456` | HTTP port for Web App / Express server (`server/server.js`) |
| `JYOTISH_PORT` | `3456` | Backend API port injected by `scripts/dev.js` during `npm run dev` |
| `HOST` | `127.0.0.1` (`0.0.0.0` in Docker) | Bind interface for Express server |
| `ALLOW_CORS` | `false` (`true` in Docker) | Enable CORS headers for API clients |
| `JYOTISH_DATA_DIR` | `./data` (`/data` in Docker) | Persistent directory for `tutorials.sqlite` |
| `JYOTISH_ADMIN_USER` | `admin` | Default Super Admin username |
| `JYOTISH_ADMIN_PASS` | `adminpass` | Default Super Admin password |
| `JYOTISH_GITHUB_TOKEN` | *(empty)* | Optional fine-grained PAT for 1-click GitHub Issue reporting |
| `JYOTISH_DB_DIALECT` | `sqlite` | Optional Knex dialect override (`pg`, `mysql2`, etc.) |
| `DATABASE_URL` | *(empty)* | Connection string when switching away from default SQLite (`sql.js`) |

### Launch Workflows

#### 1. Desktop Development (`npm run dev`)
`scripts/dev.js` coordinates the full local dev stack:
1. Spawns Vite dev server on `http://127.0.0.1:5173` with `JYOTISH_PORT=3456`.
2. Polls until Vite responds (`< 500`, 30s timeout).
3. Launches Electron (`.`) with `VITE_DEV_SERVER_URL=http://127.0.0.1:5173` and `JYOTISH_PORT=3456`.
4. Cleans up both child processes when either exits or receives `SIGINT`/`SIGTERM`.

```bash
npm run dev
```

#### 2. Web Application Mode (`npm run start:web`)
Builds the Vite production bundle (`dist/`) and launches Express serving UI, REST API, SPA routes, SEO files, and `/mcp`:

```bash
npm run start:web
# Or run server only after an existing build:
npm run server
```

#### 3. Electron Desktop Production (`npm start`)
```bash
npm run build
npm start
```

#### 4. Package Platform Installers (`npm run dist`)
```bash
npm run dist
# Artifacts generated in release/:
# - Windows: NSIS .exe & portable .exe
# - Linux:   .AppImage & .deb (executableName: jyotish-pro)
# - macOS:   .dmg & .zip
```

#### 5. Testing & Integrity Commands
```bash
npm test              # Runs all 6 integrity, KP, Horary & Numerology suites
npm run test:ui       # Builds app & runs Electron headless E2E test via xvfb
node server/db/cli.js status    # Inspect Knex migration status
node server/db/cli.js rollback  # Rollback last migration batch
```

---

## 4. Client-Side SPA URL Routing (`src/utils/routes.js`)

All frontend modules and Admin Dashboard sections map directly to browser URLs using History API (`pushState` / `popstate`) with **zero SSR required**.

### Frontend Routes (`ROUTE_MAP`)

| URL Path | Mode / View | Tab ID |
|---|---|---|
| `/` | `app` (`classic`) | `chart` |
| `/vedic/chart` | `app` (`classic`) | `chart` |
| `/vedic/varga`, `/vedic/vargas` | `app` (`classic`) | `varga` |
| `/vedic/extra` | `app` (`classic`) | `vedic-extra` |
| `/vedic/ashtakavarga` | `app` (`classic`) | `ashtakavarga` |
| `/vedic/houses` | `app` (`classic`) | `houses` |
| `/vedic/planets` | `app` (`classic`) | `planets` |
| `/vedic/dasha` | `app` (`classic`) | `dasha` |
| `/vedic/transit` | `app` (`classic`) | `transit` |
| `/vedic/predict` | `app` (`classic`) | `predict` |
| `/vedic/ask` | `app` (`classic`) | `ask` |
| `/kp/chart` | `app` (`kp`) | `kp-chart` |
| `/kp/significators` | `app` (`kp`) | `kp-sig` |
| `/kp/dasha` | `app` (`kp`) | `kp-dasha` |
| `/kp/predict` | `app` (`kp`) | `kp-predict` |
| `/kp/horary` | `app` (`kp`) | `kp-horary` |
| `/numerology` | `app` (`numero`) | `numero-main` |
| `/numerology/name` | `app` (`numero`) | `numero-name` |
| `/numerology/match` | `app` (`numero`) | `numero-match` |
| `/matchmaking` | `app` (`match`) | `match-main` |
| `/transits` | `rashi` | `chart` |
| `/consultation` | `contact` | `chart` |
| `/ai-astrologer` | `ai` | `chart` |

### Admin Routes (`ADMIN_ROUTE_MAP`)

| URL Path | Admin Tab ID | Section |
|---|---|---|
| `/admin`, `/admin/overview` | `overview` | ড্যাশবোর্ড |
| `/admin/pages` | `pages` | ফ্রন্টএন্ড পেজ CMS |
| `/admin/predictions` | `predictions` | প্রেডিকশন ডেটা |
| `/admin/pdf` | `pdf` | PDF বুক মেকার |
| `/admin/backup` | `backup` | এক্সপোর্ট / ইমপোর্ট |
| `/admin/settings` | `settings` | অ্যাপ সেটিংস |
| `/admin/developer` | `developer` | ডেভেলপার ও API/MCP |
| `/admin/bugs` | `bugs` | বাগ ট্র্যাকার |
| `/admin/scanner` | `scanner` | AI বাগ স্ক্যানার |
| `/admin/analytics` | `analytics` | ইউজার ও ডিভাইস ট্র্যাকিং |
| `/admin/users` | `users` | ইউজার ও পারমিশন |

---

## 5. Developer Options, REST API, MCP & AI Providers

Click **Developer** (`ডেভেলপার`) in the header (or visit `/admin/developer`) to manage:

1. **AI & OpenAPI Providers**: Save multiple OpenAI-compatible providers (OpenAI, Groq, OpenRouter, Gemini, Ollama, or custom endpoints). Settings persist in `localStorage` and Electron's `userData/settings.json`.
   - `sendAiChatRequest` (`src/utils/aiProviders.js`) supports **`AbortSignal`** for instant stop/cancel during PDF Book generation or long chat runs.
   - `AiChatView.jsx` activates when a Kundali is open, isolates multi-chat history per Kundali (`getKundaliKey`), displays collapsible thinking logs (`AiThinkingPanel.jsx`), and renders Markdown safely.
2. **Web Search Grounding (`server/webSearch.js`)**: `POST /api/web-search` strips personal birth data (`stripPersonalInfo` + `buildSafeSearchQuery`) and supports **DuckDuckGo** (zero-key default), **Tavily**, **Serper.dev**, and **Brave Search** with a 15-minute TTL cache and 6s timeout.
3. **API Server & Endpoints**: Toggle the CORS-enabled Express API server ON/OFF (default port `3457`), test endpoints live, or inspect responses.
4. **MCP Server**: Connect AI clients via **stdio** (`npm run mcp`) or **HTTP** (`http://127.0.0.1:3457/mcp` when enabled).

---

## 6. Multi-Platform CI/CD Releases (GitHub Actions)

The workflow in **`.github/workflows/release.yml`** runs on pushes to `main` or `v*` tags:

- **Runtime**: Both `test` and `build` jobs use `actions/setup-node@v4` with **`node-version: '22'`** (and **no** `cache: 'npm'`).
- **Install command**: `npm install --no-audit --no-fund` (uses `"overrides": { "@peculiar/json-schema": "1.1.12" }` cleanly).
- **Jobs**:
  1. **`test` (`ubuntu-latest`)**: Runs `npm test`, `npm run build`, and `npm run test:ui`.
  2. **`build` matrix** (runs after `test` passes):
     - Windows (`windows-latest`): NSIS `.exe` installer & portable `.exe`.
     - Linux (`ubuntu-latest`): `.AppImage` & `.deb` (`jyotish-pro`).
     - macOS (`macos-latest`): `.dmg` & `.zip`.
  3. **`release`**: Publishes a GitHub Release with compiled installers attached.

> **Important for GitHub CI:** Always ensure `.github/workflows/release.yml`, `package.json`, and `package-lock.json` are committed together in the repository root, and remove any older workflow files in `.github/workflows/` that still reference `node-version: '20'` or `cache: 'npm'`.

---

## 7. Web Deployment & Docker

### Run Without Docker
```bash
npm install
npm run start:web
# Serves at http://localhost:3456 (configurable via PORT env var)
```

### Run With Docker Compose (Recommended — Persistent Volume)
```bash
docker compose up -d --build
```
- **Web App UI**: `http://localhost:3456`
- **Health Check**: `http://localhost:3456/health`
- **REST API**: `http://localhost:3456/api/...`
- **MCP Endpoint**: `http://localhost:3456/mcp`
- **Custom Port**: `PORT=8080 docker compose up -d --build`

`docker-compose.yml` creates a named volume `jyotish_data:/data` and sets `JYOTISH_DATA_DIR=/data` so `tutorials.sqlite` persists across rebuilds and container restarts.

### Manual `docker run`
```bash
docker build -t jyotish-web .
docker volume create jyotish_data
docker run -d \
  --name jyotish-web \
  --restart unless-stopped \
  -p 3456:3456 \
  -e JYOTISH_DATA_DIR=/data \
  -e JYOTISH_ADMIN_USER=admin \
  -e JYOTISH_ADMIN_PASS=your-strong-password \
  -v jyotish_data:/data \
  jyotish-web
```

### Backup & Restore SQLite Database
```bash
# Backup
docker cp jyotish-web:/data/tutorials.sqlite ./tutorials-backup.sqlite

# Restore
docker cp ./tutorials-backup.sqlite jyotish-web:/data/tutorials.sqlite
docker restart jyotish-web
```

### Search Engine & AI/LLM Crawler Endpoints
- **`/llms.txt`** (and `/lm.txt`) — Concise Markdown index for AI crawlers
- **`/llms-full.txt`** — Full multilingual (`EN`/`BN`/`HI`) LLM index
- **`/sitemap.xml`** — Dynamic XML sitemap
- **`/robots.txt`** — Explicit crawler permissions (`GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`, `*`)
- **`/admin`** — Direct Admin CMS, AI Bug Scanner & PDF Book Maker portal

---

## 8. Troubleshooting App Launch & Build Issues

### macOS
1. **"Jyotish is damaged and can’t be opened."**
   ```bash
   xattr -cr /Applications/Jyotish.app
   ```
2. **Apple Silicon (`arm64`) signature error / immediate crash:**
   ```bash
   codesign --force --deep --sign - /Applications/Jyotish.app
   ```
3. **Unidentified Developer prompt:** Right-click `Jyotish.app` → **Open**, or **System Settings → Privacy & Security → Open Anyway**.

### Linux
1. **AppImage fails (`Permission denied` or missing `libfuse.so.2`):**
   ```bash
   chmod +x Jyotish-*.AppImage
   # Ubuntu 22.04:
   sudo apt update && sudo apt install -y libfuse2
   # Ubuntu 24.04+:
   sudo apt update && sudo apt install -y libfuse2t64
   ./Jyotish-*.AppImage --no-sandbox
   ```
2. **Chromium SUID sandbox or GPU black screen:**
   ```bash
   jyotish-pro --no-sandbox --disable-gpu
   ```
3. **`.deb` dependency fix:**
   ```bash
   sudo dpkg -i jyotish-pro_*.deb
   sudo apt-get install -f -y
   ```

### Windows
1. **SmartScreen warning ("Windows protected your PC"):** Click **More info → Run anyway**, or run in PowerShell:
   ```powershell
   Unblock-File -Path "$env:USERPROFILE\Downloads\Jyotish*.exe"
   ```
2. **Antivirus / corporate install policy block:** Use the **Portable `.exe`** asset directly.

### Local Development, Build & CI Errors
1. **`dist/index.html not found` on `npm start`:**
   ```bash
   npm run build && npm start
   ```
2. **Port `5173` or `3456` already in use:**
   ```bash
   npx kill-port 5173 3456
   # Or run on a custom backend port:
   JYOTISH_PORT=4000 npm run dev
   ```
3. **Native `sweph` addon error (`NODE_MODULE_VERSION` mismatch):**
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```
4. **GitHub Actions `Dependencies lock file is not found` or `Acquiring 20.x`:**
   - Ensure the repo's `.github/workflows/release.yml` is updated to `node-version: '22'` without `cache: 'npm'`, and commit `package-lock.json` in the repo root (verify no second old `.yml` workflow remains).
5. **Docker port `3456` already allocated / health check:**
   ```bash
   PORT=8080 docker compose up -d --build
   docker compose logs -f jyotish-web
   curl http://localhost:3456/health
   ```

---

## 9. Backend GitHub Bug Tracker & Token Configuration

End users do not enter GitHub tokens in the UI. Configure the token strictly on the backend:

1. Create a **Fine-grained PAT** on GitHub scoped to **`imshibaji/jyotish-pro`** with **Issues: Read and write**.
2. Configure **`server/bugConfig.js`**:
   ```js
   module.exports = {
     githubOwner: 'imshibaji',
     githubRepo: 'jyotish-pro',
     githubIssueToken: process.env.JYOTISH_GITHUB_TOKEN || 'github_pat_YOUR_TOKEN_HERE',
   };
   ```
3. **CI/CD**: Store `JYOTISH_GITHUB_TOKEN` in **GitHub Repo → Settings → Secrets and variables → Actions** (`scripts/inject-bug-token.js` injects it during build).
4. **Docker**: Pass `JYOTISH_GITHUB_TOKEN` via `environment:` in `docker-compose.yml`.
5. **Fallback**: If empty, submitting a bug opens a pre-filled GitHub Issue URL in the browser.

---

## 10. SQLite Prediction CMS & Default Admin Configuration

The embedded **SQLite** database (`sql.js` via Knex.js) lives at:
- **Electron Desktop**: `<userData>/tutorials.sqlite`
- **Web / Docker**: `JYOTISH_DATA_DIR/tutorials.sqlite` (e.g. `/data/tutorials.sqlite`)

Edit **`server/adminConfig.js`** (or set `JYOTISH_ADMIN_USER` / `JYOTISH_ADMIN_PASS`):
```js
module.exports = {
  defaultUsername: process.env.JYOTISH_ADMIN_USER || 'admin',
  defaultPassword: process.env.JYOTISH_ADMIN_PASS || 'adminpass',
};
```

Core Prediction & Astro-GPT API endpoints:
- `POST /api/astro-gpt` — Personalized Vedic + KP + Knowledge Base consultation (`bn`, `hi`, `en`)
- `GET /api/prediction-rules` — Fetch all prediction & knowledge rules
- `PUT /api/prediction-rules/:id` — Update any rule in EN/BN/HI (Admin Bearer token)
- `POST /api/admin/prediction-rules/backfill` — Backfill missing zero-blank rules
- `POST /api/admin/login` — Authenticate and receive Bearer session token
- `POST /api/admin/scanner/scan` — Run AI Self-Testing & 3-language Bug Fix scan
- `POST /api/admin/scanner/apply-fix` — Apply a single explicitly approved fix

---

## 11. Knex.js Database, Migrations, Seeding & Dialect Switching

- `knexfile.js` — Root Knex configuration (`development` & `production`)
- `server/db/config.js` — Central database dialect config
- `server/db/sqlJsKnexClient.js` — Custom Knex adapter for `sql.js` (zero C++ build needed)
- `server/db/migrations/001_initial_schema.js` — 12 core tables (`admin_config`, `admin_sessions`, `prediction_rules`, `cms_pages`, `app_settings`, `sub_users`, `bug_reports`, `app_users`, `app_user_sessions`, `device_registry`, `profile_views`, `usage_events`)
- `server/db/seeders/001_initial_seed.js` — Idempotent master seeder (Super Admin, 398 zero-blank Prediction & Astro-GPT rules, CMS pages)
- `server/db/index.js` — Auto-runs migrations & seeds on startup
- `server/db/cli.js` — CLI runner (`npm run db:migrate`, `npm run db:seed`, `node server/db/cli.js status|rollback`)

To switch to PostgreSQL or MySQL:
1. Install driver (`npm install pg` or `npm install mysql2`).
2. Set `JYOTISH_DB_DIALECT=pg` and `DATABASE_URL=postgres://user:password@localhost:5432/jyotish_pro`.
3. Run `npm run db:migrate && npm run db:seed`.

---

## 12. Feature & Release History (`v1.0.91 – v1.1.78`)

### 12.1 Astro-GPT, Knowledge Base & 398-Rule Matrix (`v1.0.105 – v1.1.21`)
- **`server/astroKnowledge.js`**: Trilingual (`bn`, `hi`, `en`) Vedic + KP Knowledge Engine covering 12 Rashis, 9×12 Planet-House matrix, 27×4 Nakshatras, Job vs Business, Loan/Debt, Property/Vehicle, and Marriage deep dives.
- **Zero-Blank 398 Rules**: `matrixRulesSeed.js` (`144` Rashi×House + `108` Planet×House), `problemRulesSeed.js` (`24` Problem/Disease/Debt/Dosha/Timing rules), and `astroDomainRulesSeed.js` (`16` House+Domain rules).
- **Interactive UI**: `QuickAstroChat.jsx` floating split-drawer, `NorthChart.jsx` & `NumeroMainTab.jsx` hover/tap Good/Bad popups with `❓` Ask Astro-GPT dispatch, and `AiChatView.jsx` live graphical side inspector.
- **Tutorials Module Removed (`v1.0.106`)**: Simplified Knex schema to 12 core tables and updated default admin password to `adminpass`.
- **Admin Dashboard & Analytics (`v1.0.96 – v1.0.104`)**: Live KPIs separating Frontend Users vs Backend Sub-Admins, `PasswordResetModal.jsx`, and 100-event Activity Report cap.

### 12.2 PDF Sanitizer, Full Markdown & Vite Chunk Splitting (`v1.1.22 – v1.1.24`)
- Added `sanitizeAiProse(raw, targetLang)` in `PdfBookMaker.jsx` to collapse repetition loops, deduplicate sentences/bullets, strip self-correction chatter, and normalize mixed-script tokens.
- Upgraded `aiTextToHtml` to support headings (`#`–`######`, bold-wrapped headings), Markdown tables, ordered/unordered lists (`-`, `*`, `+`), blockquotes, horizontal rules, fenced code blocks, safe links, `~~strikethrough~~`, underscore italics, multiline bold/italic spans, and A4 print highlight CSS (`.hl-yoga`, `.hl-dasha`, `.lbl-warn`, `.lbl-good`, `.lbl-action`).
- Expanded `manualChunks` in `vite.config.js` (`vendor`, `locale-en`, `locale-hi`, `admin-pdf`, `admin`, `ai-chat`, `astro-modes`, `vendor-deps`) to clear the `> 700 kB` chunk warning.

### 12.3 Background PDF Job Store & Stop/Pause/Resume (`v1.1.25 – v1.1.26`)
- Added `AbortSignal` support in `src/utils/aiProviders.js`.
- Split PDF actions into **`✨ PDF বুক জেনারেট করুন`** and **`⬇ জেনারেট ও ডাউনলোড`**.
- Created `src/utils/pdfJobStore.js` singleton store preserving live progress, thinking trace, token/cache stats, and completed output across Admin tab switches with **Pause (0 tokens used)**, **Resume**, and **Stop** controls plus a live sidebar status card in `AdminDashboard.jsx`.

### 12.4 AI Self-Testing & 3-Language Bug Fix Scanner (`v1.1.27 – v1.1.29`)
- Added `server/selfScanner.js` scanning `prediction_rules`, `pdf_books`, `src/locales/en.js`, `src/locales/hi.js`, and all JS/JSX files across `src/` and `server/` for missing/untranslated `BN`/`HI`/`EN` strings, duplicate keys, hardcoded secret patterns, `debugger`, `FIXME`/`BUG` comments, and oversized modules.
- Added admin-protected endpoints `POST /api/admin/scanner/scan` and `POST /api/admin/scanner/apply-fix` (strict single-row approval: `locale_add`, `locale_update`, `prediction_rule_i18n`, file edits).
- Built `src/components/admin/AdminBugScanner.jsx` (`🩺 AI বাগ স্ক্যানার`) with full trilingual UI localization (`src/locales/en.js` & `src/locales/hi.js`), persistent AI provider/model selection (`jyotish.scannerAiSelection.v1`), `BN`/`HI`/`EN` filter pills, and a **Color-Coded Diff Preview Modal** (`− Before` / `+ After`).

### 12.5 Complete SPA URL Routing & CI/Auth Fixes (`v1.1.30 – v1.1.33`)
- **`v1.1.30`**: Added full `ROUTE_MAP` (24 frontend routes) and `ADMIN_ROUTE_MAP` (12 admin routes) in `src/utils/routes.js` with `pushState`/`popstate` sync in `AdminDashboard.jsx`.
- **`v1.1.58`**: Pinned Capacitor packages to stable **v7** (`@capacitor/core@7`, `@capacitor/cli@7`, `@capacitor/android@7`, `@capacitor/ios@7`, `@capacitor/assets@3`) in `.github/workflows/mobile-release.yml` to resolve the iOS Swift Package Manager error (`no versions of 'capacitor-swift-pm' match the requirement 9.2.0`).
- **`v1.1.59`**: Restricted GitHub Actions iOS Simulator builds to `ARCHS=arm64` with `ONLY_ACTIVE_ARCH=YES` in `.github/workflows/mobile-release.yml` (fixing the `x86_64` `SceneDelegate.swift` compile failure on Apple Silicon `macos-latest` / Xcode 26.6) and added a concise `error:` summary dump when `xcodebuild` fails.
- **`v1.1.60`**: Added automatic `SceneDelegateProxy` detection in `.github/workflows/mobile-release.yml` (`ios-build`) to remove and regenerate a clean Capacitor 7 `ios/` project when a repo commits a Capacitor 8+/9+ `ios/` folder, fixing `cannot find 'SceneDelegateProxy' in scope`.
- **`v1.1.61`**: Unified `.github/workflows/release.yml` into a sequential pipeline (`test` → `build` Desktop → `android-build` → `ios-build` → `release`) that automatically attaches Windows, Linux, macOS, Android (`*.apk`), and iOS Simulator (`*.zip`) files to GitHub Releases on every `main` push and `v*` tag. Switched `.github/workflows/mobile-release.yml` to manual-only (`workflow_dispatch`) to avoid parallel duplicate runs.
- **`v1.1.62`**: Updated `.github/workflows/release.yml` and `.github/workflows/mobile-release.yml` for **partial/best-effort release publishing**: added `!cancelled()` guards so Android, iOS, and Release still run sequentially even when one Desktop OS or mobile platform fails (as long as tests pass), plus `continue-on-error: true` artifact downloads, `fail_on_unmatched_files: false`, and an automated per-platform build status summary in the Release notes.
- **`v1.1.63`**: Converted `.github/workflows/release.yml` so **all 5 platforms** (Windows, Linux, macOS, Android, and iOS) build **in parallel** immediately after `test` (and Android/iOS build in parallel in `mobile-release.yml`), while keeping partial/best-effort GitHub Release creation containing only the platforms that succeeded.
- **`v1.1.64`**: Locked the top navigation bar with `fixed top-0 left-0 right-0 z-40` and `env(safe-area-inset-top)` inside `src/components/layout/Header.jsx` (with a `ResizeObserver`-measured spacer so zero content hides behind the header, and scrollable mobile menu drawer). Switched `html`, `body`, and root wrapper from `overflow-x: hidden` to `overflow-x: clip` in `src/index.css` and `src/App.jsx` so scrolling works smoothly on iOS/Android WebViews and desktop.
- **`v1.1.65`**: Fixed `Unexpected token '<', "<!doctype "... is not valid JSON` on Capacitor mobile apps by adding `safeParseJSON`, `isNativeCapacitor`, and `hasApiBase` in `src/api/client.js` (never calling `res.json()` on HTML responses) and routing `AppContext.jsx`, `I18nContext.jsx`, and `deviceTracker.js` calls through `apiUrl()`. Enhanced mobile `UpdateBanner` in `src/App.jsx` with launch/foreground/30-min GitHub Release checks, OS `Notification` support when permitted, and a toggleable one-time Android APK auto-download prompt (note: Android/iOS OS security requires user tap to complete installation).
- **`v1.1.72`**: Restored the exact **`v1.1.65`** codebase (keeping Section 13 iPad install options in `MOBILE_APP_GUIDE.md`) and removed experimental `v1.1.66–v1.1.71` local engine, `capacitor-nodejs`, offline city export, and server/local UI changes to restore reliable Web, Desktop, and Mobile connectivity.
- **`v1.1.73`**: Fixed `Could not search: Failed to fetch` in `src/components/common/PlaceSearchField.jsx` while staying strictly on the clean online `v1.1.65` / `VITE_API_BASE_URL` architecture: isolated backend `/api/place` calls plus **Open-Meteo Geocoding** and **OpenStreetMap Nominatim** HTTPS fallbacks inside separate `try/catch` blocks, replacing raw fetch exceptions with a clear connectivity message.
- **`v1.1.78`**: **Simplified Kundali route to clean `/kundali`:** Updated `kundaliPath()` in `src/utils/routes.js`, `src/context/AppContext.jsx`, and `src/App.jsx` so opening or returning to any Kundali uses strictly `/kundali` with no name or ID slug appended.
- **`v1.1.77`**: **Separated Home & Kundali Live Transit Clocks:** Added `forceGeneric = false` prop to `src/components/primary/LiveTransitTimeline.jsx` so when `forceGeneric={true}` (used with `key="home-transit"` on the Home page `/` in `src/App.jsx`), the clock strictly ignores `life` and `profileSnapshot` from `AppContext` and always renders the default 12-Rashi generic transit explorer. Opening a Kundali still renders the native-specific transit clock exclusively inside the Kundali page **Primary** tab.
- **`v1.1.76`**: **Website-style `/kundali/<slug>` routing & dedicated View Kundali header button:** Added `buildKundaliSlug()`, `kundaliPath()`, and `matchKundaliRoute()` in `src/utils/routes.js`. Opening or generating any Kundali in `AppContext.compute()` immediately updates the URL to `/kundali/<slug>` (and reloads/direct visits resolve the matching saved profile in `App.jsx`). Added `viewingHome` state so clicking the brand logo navigates back to `/` (Home view) while keeping the active Kundali loaded in memory. Replaced the `12-Rashi Transit` toggle in `Header.jsx` and `menuConfig.js` with a persistent **View Kundali** (`কুণ্ডলী দেখুন`) button highlighted in active saffron styling when viewing the Kundali page.
- **`v1.1.75`**: **Scoped `VITE_API_BASE_URL` strictly to native mobile (Capacitor) & improved transit fallback diagnostics:** `src/api/client.js` now ignores `VITE_API_BASE_URL` on Web and Desktop (Electron) so both always connect directly to their local/same-origin `/api` server. GitHub Actions mobile jobs (`release.yml` & `mobile-release.yml`) now read `github.event.inputs.api_base_url || secrets.VITE_API_BASE_URL || vars.VITE_API_BASE_URL` and emit a build warning if empty. `src/context/AppContext.jsx` now distinguishes missing mobile `VITE_API_BASE_URL`, actual offline state, and unreachable server errors when displaying cached transit data (with matching EN/HI locale entries).
- **`v1.1.74`**: **Root-cause fix for all `Failed to fetch` errors across Mobile, Web, and Desktop:** `index.html` had a restrictive `Content-Security-Policy` (`connect-src 'self' http://127.0.0.1:* ws://127.0.0.1:* ws://localhost:*`) that blocked **every** outbound `https:` request (`VITE_API_BASE_URL`, transit/horoscope, Open-Meteo, Nominatim, and GitHub Releases auto-update check). Expanded `connect-src` to allow `https: http: wss: ws:` and `img-src` to allow `https: blob:`.
- **`v1.1.57`**: Fixed GitHub Actions `ios-build` failure (`cd: ios/App/build/Build/Products/Debug-iphonesimulator: No such file or directory`) in `.github/workflows/mobile-release.yml`: removed silent `| tee` pipe masking, added `set -euo pipefail`, `-destination 'generic/platform=iOS Simulator'`, explicit `CONFIGURATION_BUILD_DIR=$GITHUB_WORKSPACE/ios-out`, and dynamic `find` lookup for `App.app`.
- **`v1.1.56`**: Fixed GitHub Actions `android-build` failure (`Warning: Failed to find package 'tools'` from `android-actions/setup-android@v3` on cmdline-tools 16.0) by removing the deprecated action and accepting licenses on the pre-installed `ubuntu-latest` Android SDK directly.
- **`v1.1.55`**: Added `branches: [main]` trigger to `.github/workflows/mobile-release.yml` so both Android APK and iOS Simulator builds run automatically on every push to `main` (while GitHub Release asset attachment remains scoped to `v*` tags). Updated **`MOBILE_APP_GUIDE.md`** Section 12.
- **`v1.1.54`**: Added **`.github/workflows/mobile-release.yml`** for automated cloud builds on `v*` tag pushes and `workflow_dispatch`: `android-build` (`ubuntu-latest`, Node 22, Java 21, Android SDK, Capacitor sync + icon assets, builds APK & attaches to GitHub Release) and `ios-build` (`macos-latest`, Capacitor iOS, unsigned `App.app` simulator bundle artifact). Documented triggers and `VITE_API_BASE_URL` secret setup in **`MOBILE_APP_GUIDE.md`** (Section 12).
- **`v1.1.53`**: Extended `UpdateBanner` in `src/App.jsx` with a **GitHub Releases auto-update checker** for Mobile/Web (`!window.desktop`). Queries `api.github.com/repos/imshibaji/jyotish-pro/releases/latest`, performs semver comparison against `APP_META.version`, selects attached `.apk` release asset URLs automatically, and opens the direct download link via `window.open` when Electron `openExternal` is absent. Added Section 11 to **`MOBILE_APP_GUIDE.md`** explaining GitHub APK releases and optional OTA JS updates (`@capgo/capacitor-updater`).
- **`v1.1.52`**: Seamless mobile status bar & navigation bar blending across Light (`#fbf5e6`) and Dark (`#1d160b`) themes. Added `viewport-fit=cover` and theme-aware `<meta name="theme-color">` to `index.html`, dynamic theme-color & root background syncing to `ThemeContext.jsx`, safe-area inset padding (`env(safe-area-inset-*)`) to `src/index.css`, and `plugins.StatusBar` configuration in `capacitor.config.json`.
- **`v1.1.51`**: Added custom Capacitor mobile app icon & splash assets generated from `build/icon.png` inside `assets/` (`icon-only.png`, safe-zone padded `icon-foreground.png`, `#1d160b` `icon-background.png`, `splash.png`, `splash-dark.png`), added `mobile:assets` script in `package.json`, and documented one-command Android/iOS icon generation in **`MOBILE_APP_GUIDE.md`** (Section 10).
- **`v1.1.50`**: Documented the **`error: invalid source release: 21`** fix (`:capacitor-android:compileDebugJavaWithJavac`) in **`MOBILE_APP_GUIDE.md`** (Prerequisites + Section 8.1 Gradle troubleshooting), noting that Capacitor 7+ / Gradle 8.14.3 requires **JDK 21 (`jbr-21` / `openjdk@21`)** rather than JDK 17.
- **`v1.1.49`**: Expanded **`MOBILE_APP_GUIDE.md`** with Sections 8 & 9: a complete system-wise **Installation & Deployment Quick-Fix Playbook** (Android Studio & Gradle including `SocketTimeoutException` / manual `file://` fix, APK/AAB & Play Console signing/versionCode issues, iOS/Xcode/CocoaPods & TestFlight/App Store fixes, Windows/macOS/Linux OS-specific gotchas, Runtime/WebView/Offline/CORS fixes) and a 10-point pre-deployment checklist.
- **`v1.1.48`**: Added **Lahiri / KP (Krishnamurti) Ayanamsa** switching inside `LiveTransitTimeline.jsx` (`calcAyanamsa`, `KP = Lahiri − 0.10055°`). Implemented pure-JS **Sign Lord / Star Lord / Sub Lord** calculation (`computeKpLords` using standard 120-year Vimshottari sub-divisions) across all 12 planets and added live **KP Transit Verdict** insights (`activeKpInsight`) evaluating Star Lord and Sub Lord transit houses in pure `en`/`bn`/`hi` with zero mixed-language leaks.
- **`v1.1.47`**: Fixed false offline popup and stale cached transit fallback in `src/context/AppContext.jsx`. Removed blind `navigator.onLine` early-returns in `compute()`, `ensureKp()`, and `ensureNumero()` so the app always attempts at least one live server fetch first and falls back to cache only inside the network `catch` block. Prevented server validation errors (`!x.success`) from falsely triggering the `No internet connection` popup. Updated the browser `offline` event listener to probe `/api/horoscope` before marking the app offline.
- **`v1.1.46`**: Added lightweight, optional standalone mobile app packaging (**Android APK/AAB & iOS via Capacitor**) without duplicating UI code or affecting Web/Server/PWA/Electron builds. Created `capacitor.config.json`, `.env.mobile.example`, and comprehensive **`MOBILE_APP_GUIDE.md`** (architecture, one-time setup, build/release steps, and 12-item troubleshooting matrix covering `sweph`, CORS, cleartext HTTP, JDK 17/Gradle, CocoaPods, SW cache, safe areas, back button, and version sync). Updated `src/api/client.js` with optional `VITE_API_BASE_URL` (defaults to relative `/api/...` when unset) and added `mobile:sync`, `mobile:android`, and `mobile:ios` scripts in `package.json`.
- **`v1.1.45`**: Removed the sweeping second-hand needle from `LiveTransitTimeline.jsx` (keeping the 60-second clock bezel ticks, center live clock readout, outer planets, BCE/CE Julian Day jump, and green favorability trend graph). Fixed mobile viewport overflow in the Birth Details form (`Sidebar.jsx`: `grid-cols-1 sm:grid-cols-2` for gender/date, `grid-cols-1 sm:grid-cols-3` for lat/lng/tz, `w-full min-w-0 max-w-full` inputs), `PlaceSearchField.jsx` (`min-w-0 flex-1` inside flex row), `App.jsx` (explicit `grid-cols-1` before `lg:grid-cols-[330px_minmax(0,1fr)]`, `w-full min-w-0` sidebar wrapper, `overflow-x-hidden` shell), and `LiveTransitTimeline.jsx` (`grid-cols-1` main split and `grid-cols-2 sm:grid-cols-3 md:grid-cols-4` planet grid).
- **`v1.1.44`**: Enhanced `LiveTransitTimeline.jsx` with outer modern planets (**Uranus**, **Neptune**, **Pluto**) featuring J2000.0 geocentric orbital computation, dashed outer rings on the wheel, 12-planet grid (`grid-cols-3 sm:grid-cols-4`), retrograde detection, and pure trilingual (`en`/`bn`/`hi`) house-based meanings. Replaced epoch-timestamp math with **Astronomical Julian Day (`ymdToJd`/`jdToYmd`)** supporting deep **BCE & CE** historical/future date jumps (e.g., `3000 BCE`, `500 CE`, `1700 CE`, `2000 CE`) with instant Nakshatra, Pada, and retrograde updates. Added a 25-point interactive **Live Favorability Trend Graph** highlighting favorable periods in green (`≥60%`), mixed in amber, and challenging in rose, clickable to jump directly along the timeline. Preserved all prior fixes (`Primary` tab first, stacked `ModeTabs` UI, hidden `SubTabs` for Primary, `0.25×`–`2×` clock-synced speed).
- **`v1.1.43`**: Fixed `ModeTabs.jsx` to always position `primary` immediately before `classic` even when legacy saved `siteSettings.modeMenu` omits `primary`, and redesigned mode tab buttons as clean equal-height 2-line stacked cards (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-5`) so labels wrap cleanly without crowding. Hid the redundant single-tab bar in `SubTabs.jsx` when `activeMode === 'primary'`. In `LiveTransitTimeline.jsx`, replaced speeds `[1, 2, 4]` with calmer `[0.25, 0.5, 0.75, 1, 2]` (removing `4×`), slowed base `daysPerSec`, added 60-second clock bezel ticks, a sweeping live second-hand needle, a center `HH:MM:SS` live clock readout, and server time sync via `/api/horoscope` with graceful local fallback.
- **`v1.1.42`**: Added the new **Primary** (`প্রাথমিক` / `प्राथमिक`) mode tab right before Vedic Astrology (`classic`) in `menuConfig.js`, `ModeTabs.jsx` (5-column responsive grid), `constants.js`, `routes.js` (`/primary`), `AppContext.jsx`, and all three locale files (`en.js`, `bn.js`, `hi.js`). Created `src/components/primary/LiveTransitTimeline.jsx` with a pure-JS Lahiri sidereal orbital ephemeris, smooth animated SVG zodiac wheel, interactive timeline slider (`±30 Days`, `±1 Year`, `±5 Years`, `±12 Years`), Play/Pause auto-animation (`1×`/`2×`/`4×`), live favorability meter, Sade Sati / Dhaiya / Jupiter / Saturn highlights, and clickable 9-planet detail panel. Rendered prominently on the initial landing screen (`!life`) with a selectable Rashi filter, and anchored to the native's natal Moon/Lagna with natal planet ghost markers when a birth chart is loaded. Verified pure EN/BN/HI localization with zero mixed-language leaks.
- **`v1.1.41`**: Removed the collapsible `<details>`/`<summary>` UI in Vedic `TransitTab.jsx` so per-planet transit results remain expanded and directly visible; fixed mixed-language chart hover popovers (`NorthChart.jsx` `Good দিক` / `अच्छा দিক` → explicit `en`/`hi`/`bn` labels without double-translating; `NumeroMainTab.jsx` `NUM_QUICK_INFO` converted to explicit `{ en, bn, hi }` objects eliminating all 18 leaks); and added 28 missing `tr()` translations across `AiAnswerCard`, `AiChatView`, `AskTab`, `KpPredictTab`, `NorthChart`, `UserAuthModal`, and `NumeroMainTab` into `src/locales/en.js` and `src/locales/hi.js` (verified 0 Bengali leaks in EN and HI modes).
- **`v1.1.40`**: Fixed end-to-end multi-language (`en` base, `bn`, `hi`) switching across frontend and backend: removed the 4-word translation cutoff and switched `englishMatchers` to `WeakMap` caching in `src/utils/i18n.js`; updated `document.title` and `apple-mobile-web-app-title` directly in `I18nContext.jsx` and `index.html`; standardized remaining `bn` defaults to `en` in `chartCache.js`, `ageTimeline.js`, `AppContext.jsx`, `server/server.js` (`handleAstroGpt`, `handlePageSsr`), and `server/ssrTutorials.js`; fixed 25 corrupted single-word Bengali mappings (`illness`, `business`, `government`, `wedding`, `spouse`, `foreign`, `exam`, `degree`, `land`, etc.) in `server/locales/bn.js`; and localized hardcoded strings/prompt headings in `NorthChart.jsx`, `AskTab.jsx`, `KpPredictTab.jsx`, `NumeroMainTab.jsx`, and `Sidebar.jsx`.
- **`v1.1.39`**: Added shared `src/utils/ageTimeline.js` (`parseBirthDate`, `computeAgeInfo`, `buildAgeWisePhases`, `buildAgePromptContext`, `buildAgeTimelineHtml`) wired into `AiChatView.jsx`, `AskTab.jsx`, `KpPredictTab.jsx`, and `PdfBookMaker.jsx` so every future prediction anchors strictly to exact DOB-calculated age and renders an age-wise Past/Present/Future roadmap inside PDF books.
- **`v1.1.38`**: Optimized `src/utils/aiScriptGate.js` & `src/utils/aiProviders.js` with compact `[LANG:bn/hi]` system directives, zero-token local glossary replacements (`LOCAL_GLOSSARY_BN`/`LOCAL_GLOSSARY_HI`), paragraph-level selective rewriting (`extractImpureParagraphs` / `buildSelectiveRewriteMessages` / `mergeRewrittenParagraphs`), calibrated `0.88` threshold, and optional `rewriteModel`/`rewriteProvider` routing.
- **`v1.1.37`**: Added app-wide `src/utils/aiScriptGate.js` (`detectTargetLang`, `injectStrictScriptDirective`, `stripThinkingAndLeakage`, `evaluateScriptPurity`, `buildRewriteMessages`) wired into `sendAiChatRequest` in `src/utils/aiProviders.js` to enforce strict Bengali/Hindi script purity with automatic single-pass Editor Rewriting across Astro-GPT Chat, Vedic AskTab, KP PredictTab, and PDF Book Maker.
- **`v1.1.36`**: Added `cleanBengaliRuleText` in `PdfBookMaker.jsx`, localized remedy card labels (`মন্ত্র`, `দান`, `অনুশীলন`) and nakshatra purushartha/syllable badges, and fixed `["house", "জমি"]` → `["house", "ভাব"]` in `server/locales/bn.js`.
- **`v1.1.35`**: Allowed internal `about:blank`/`blob:` popups in `main.js` `setWindowOpenHandler`, added direct `save-html-as-pdf` IPC handler in `main.js` + `preload.js` (bypassing popup blockers for Desktop PDF book downloads), upgraded `sanitizeAiProse` to strip `<think>`/English reasoning scratchpads & stray foreign scripts, and fixed Bengali `<mark>` suffix shaping in `PdfBookMaker.jsx`.
- **`v1.1.34`**: Added reusable `src/components/ai/AiAnswerCard.jsx` (`AiAnswerCard`, `AiStatusPill`, `useActiveAiProvider`) wired into both `AskTab.jsx` and `KpPredictTab.jsx` for structured, chart-grounded AI answers when an LLM provider is active, and fixed blank `MarkdownView` (`text` → `content`) prop bug.
- **`v1.1.33`**: Switched CI lockfile cleanup to cross-platform `node -e "require('fs').rmSync(...)"`, fixed macOS `not a file` code-signing error caused by empty `CSC_LINK`, and guarded `crypto.timingSafeEqual` byte lengths in `server/tutorialDb.js` `verifyPassword()`.
- **`v1.1.32`**: Fixed `@hapi/tlds@1.1.13` HTTP 404 via `"overrides": { "@hapi/tlds": "1.1.6" }` (and verified `sha512` in `package-lock.json`), and updated `.github/workflows/release.yml` to run `rm -f package-lock.json && npm install --no-audit --no-fund` so CI never fails on stale lockfile entries.
- **`v1.1.31`**: Fixed `@peculiar/json-schema@1.1.13` HTTP 404 via `"overrides": { "@peculiar/json-schema": "1.1.12" }`, aligned `engines.node` to `>=22.12.0`, and updated `.github/workflows/release.yml` to Node `22` with `npm install --no-audit --no-fund`.
