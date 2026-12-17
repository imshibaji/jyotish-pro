# Jyotish Desktop — Developer Guide & Documentation

Welcome to the **Jyotish Desktop** developer documentation. This guide explains the project architecture, how to configure developer ownership & footer metadata in code, how to run tests and builds locally, and how the automated multi-platform GitHub Actions release pipeline works.

---

## 1. Architecture Overview

| Layer | Technology | Entry / Key Files |
|---|---|---|
| **Desktop Shell** | Electron 33 | `main.js`, `preload.js` |
| **Astrology Engine** | Express 5 + Swiss Ephemeris (`sweph`) | `server/server.js`, `server/functions.js`, `server/kp.js`, `server/rashiTransit.js` |
| **MCP Server** | JSON-RPC 2.0 (stdio & HTTP `/mcp`) | `server/mcp.js` |
| **Frontend UI** | Vite 6 + React 18 + Tailwind CSS v4 | `src/App.jsx`, `src/index.css`, `src/context/*`, `src/components/*` |
| **Translations** | Bengali base + EN/HI dictionaries | `src/locales/en.js`, `src/locales/hi.js`, `server/locales/*` |

---

## 2. Customizing Footer, Developer Attribution & Version (Code Configuration)

All proprietary ownership, developer details, website links, "Powered by" stack, and version strings are centrally configured in **`src/config/appMeta.js`** and rendered by **`src/components/layout/Footer.jsx`**.

### Step 1: Edit `src/config/appMeta.js`

```js
export const APP_META = {
  appName: 'Jyotish Desktop',
  version: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0',
  developerName: 'Your Name / Organization',
  websiteUrl: 'https://your-website.com',
  websiteLabel: 'your-website.com',
  poweredBy: 'Swiss Ephemeris · Electron · React · Tailwind CSS',
  copyrightYear: new Date().getFullYear(),
};
```

- **`developerName`**: Displayed as *"Developed By: ..."* in the footer.
- **`websiteUrl` & `websiteLabel`**: Clicking the link opens `websiteUrl` in the user's default system browser via Electron's `shell.openExternal` (handled safely in `Footer.jsx` and `main.js`).
- **`poweredBy`**: Displayed as *"Powered By: ..."*.
- **`version`**: Automatically read from `package.json` (`"version"`) via `vite.config.js` (`__APP_VERSION__`).

### Step 2: Update App Version & Package Metadata in `package.json`

To bump the version across the footer, Electron binary metadata, and GitHub Release tags, update `"version"` and `"author"` in `package.json`:

```json
{
  "name": "jyotish-desktop",
  "version": "1.0.0",
  "author": "Shibaji Debnath"
}
```

### Step 3: Customize Footer Styling (`src/components/layout/Footer.jsx`)

`Footer.jsx` uses Tailwind CSS v4 utility classes and the `no-print` class (so it stays clean on screen and is excluded from PDF exports). It automatically translates labels (`Developed By:`, `Powered By:`, `Version`, `All rights reserved`) into English, Bengali, and Hindi via `useI18n()`.

---

## 3. Local Development, Testing & Building

### Prerequisites
- **Node.js 18+** (Node 20 LTS recommended)
- **npm 9+**

### Commands

```bash
# 1. Install dependencies
npm install

# 2. Run Vite + Express + Electron in development mode
npm run dev

# 3. Run backend unit tests (KP, Horary, Numerology)
npm test

# 4. Run Electron UI E2E test (Linux headless via xvfb)
npm run test:ui

# 5. Compile Vite production bundle (outputs to dist/)
npm run build

# 6. Build desktop installer for your current OS (outputs to release/)
npm run dist
```

---

## 4. Developer Options, REST API, MCP & AI Chatbot

Inside the app header, click **Developer** (`ডেভেলপার`) to access three developer tabs:

1. **AI & OpenAPI Providers**: Save multiple OpenAI-compatible providers (OpenAI, Groq, OpenRouter, Gemini, Ollama, or custom endpoints). Settings persist one-time in `localStorage` and Electron's `userData/settings.json`.
   - The full-screen **AI Chatbot** (`src/components/ai/AiChatView.jsx`) activates only when a Kundali is open, isolates multi-chat history per Kundali (`getKundaliKey`), displays collapsible `<details>` thinking/background process logs, and renders Markdown responses to HTML (`src/components/common/MarkdownView.jsx`).
2. **API Server & Endpoints**: Toggle the CORS-enabled Express API server ON/OFF (default port `3457`), test endpoints live, or open them in a browser.
3. **MCP Server**: Connect AI clients via **stdio** (`npm run mcp`) or **HTTP** (`http://127.0.0.1:3457/mcp` when the Developer API server is running).

---

## 5. Multi-Platform CI/CD Releases (GitHub Actions)

The workflow in **`.github/workflows/release.yml`** runs automatically whenever code is pushed to `main` (or a `v*` tag is pushed):

1. **`test` job (`ubuntu-latest`)**: Runs `npm test`, `npm run build`, and `npm run test:ui`.
2. **`build` matrix** (runs only if `test` passes):
   - **Windows (`windows-latest`)**: Produces one-click NSIS `.exe` installer.
   - **Linux (`ubuntu-latest`)**: Produces `.AppImage` and `.deb` installers.
   - **macOS (`macos-latest`)**: Produces `.dmg` and `.zip` packages.
3. **`release` job**: Publishes a GitHub Release with all compiled platform installers attached for direct download.

---

## 6. Web Deployment & Docker

Jyotish Desktop can also be deployed directly as a **Web Application** (serving the compiled React UI, REST API, and HTTP `/mcp` endpoint from a single Express server).

### Run as a Web App (Without Docker)

```bash
npm install
npm run start:web
# Opens at http://localhost:3456 (configurable via PORT env var)
```

### Run with Docker Compose (Recommended)

```bash
docker compose up -d --build
```

- **Web App UI**: `http://localhost:3456`
- **Health Check**: `http://localhost:3456/health`
- **REST API**: `http://localhost:3456/api/...`
- **MCP Endpoint**: `http://localhost:3456/mcp`

To run on a custom port (e.g. `8080`):

```bash
PORT=8080 docker compose up -d --build
```

---

## 7. Troubleshooting App Launch Issues (Quick Fix Syntax)

If the app fails to open or throws a system warning on launch, use the exact commands below for your platform.

### macOS

1. **"Jyotish is damaged and can’t be opened. You should move it to the Bin."**
   Clear the macOS download quarantine attribute after dragging `Jyotish.app` to `/Applications`:
   ```bash
   xattr -cr /Applications/Jyotish.app
   ```
2. **Apple Silicon (`arm64`) Signature Error / App Crashes Immediately**:
   Re-apply an ad-hoc signature locally:
   ```bash
   codesign --force --deep --sign - /Applications/Jyotish.app
   ```
3. **Unidentified Developer Prompt**:
   Right-click `Jyotish.app` → **Open**, or go to **System Settings → Privacy & Security → Open Anyway**.

---

### Linux

1. **AppImage Does Not Launch (`Permission denied` or `dlopen(): error loading libfuse.so.2`)**:
   ```bash
   chmod +x Jyotish-*.AppImage
   # On Ubuntu 22.04:
   sudo apt update && sudo apt install -y libfuse2
   # On Ubuntu 24.04+:
   sudo apt update && sudo apt install -y libfuse2t64
   ./Jyotish-*.AppImage --no-sandbox
   ```
2. **Chromium SUID Sandbox or GPU Black Screen**:
   ```bash
   jyotish-desktop --no-sandbox --disable-gpu
   ```
3. **`.deb` Package Dependency Fix**:
   ```bash
   sudo dpkg -i jyotish-desktop_*.deb
   sudo apt-get install -f -y
   ```

---

### Windows

1. **SmartScreen Warning ("Windows protected your PC")**:
   Click **More info → Run anyway**, or unblock the downloaded `.exe` in PowerShell:
   ```powershell
   Unblock-File -Path "$env:USERPROFILE\Downloads\Jyotish*.exe"
   ```
2. **Installer Blocked by Antivirus / Work Policy**:
   Download and run the **Portable `.exe`** release asset directly (no installation or administrator rights required).

---

### Local Development & Build Errors

1. **`dist/index.html not found` on `npm start`**:
   ```bash
   npm run build && npm start
   ```
2. **Port `5173` or `3456` Already in Use**:
   ```bash
   npx kill-port 5173 3456
   # Or run on a custom backend port:
   JYOTISH_PORT=4000 npm run dev
   ```
3. **Native `sweph` Addon Error (`NODE_MODULE_VERSION` mismatch)**:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

---

### Docker Web App Issues

1. **Port `3456` Already Allocated**:
   ```bash
   PORT=8080 docker compose up -d --build
   ```
2. **Check Container Logs & Health**:
   ```bash
   docker compose logs -f jyotish-web
   curl http://localhost:3456/health
   ```

---

## 8. Backend GitHub Bug Tracker & Token Configuration

End users do **not** enter any GitHub token in the frontend UI. Instead, you configure your GitHub token strictly on the backend so bug reports register directly into your repository's **GitHub Issues**.

### Step 1: Create a Scoped Fine-Grained GitHub Token

1. Go to **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Click **Generate new token**.
3. Under **Repository access**, select **Only select repositories** → choose **`imshibaji/jyotish-pro`**.
4. Under **Repository permissions**, set **Issues** to **Read and write** (leave all other permissions as *No access*).
5. Generate and copy the token (`github_pat_...`).

### Step 2: Configure the Token in Backend Code

Open **`server/bugConfig.js`** and set `githubIssueToken`:

```js
module.exports = {
  githubOwner: 'imshibaji',
  githubRepo: 'jyotish-pro',
  githubIssueToken: process.env.JYOTISH_GITHUB_TOKEN || 'github_pat_YOUR_TOKEN_HERE',
};
```

- **For GitHub Actions Releases (Recommended)**: Add `JYOTISH_GITHUB_TOKEN` in **GitHub Repo → Settings → Secrets and variables → Actions** (as a Secret or Variable). During CI builds, `scripts/inject-bug-token.js` automatically injects it into `server/bugConfig.js` before packaging without ever committing the token to Git.
- **For Local Desktop Builds (`npm run dist`)**: Set the token in `server/bugConfig.js` before building (do **not** commit your live secret token to a public git repo; or inject it during private CI builds).
- **For Web App / Docker (`docker-compose.yml`)**: Pass it safely as an environment variable without editing code:
  ```yaml
  environment:
    JYOTISH_GITHUB_TOKEN: "github_pat_YOUR_TOKEN_HERE"
  ```

### Step 3: How Submission Works

- **When `githubIssueToken` is configured**: Clicking **Submit to GitHub Issues** in the app sends the report + user comment + auto-captured diagnostics through the backend (`main.js` IPC / `POST /api/report-bug`) and creates the GitHub Issue in 1 click.
- **When `githubIssueToken` is left empty**: The app automatically opens a pre-filled GitHub Issue form (`issues/new?title=...&body=...`) in the user's browser so any user can still submit the bug report with 1 click.

---

## 9. SQLite Prediction CMS & Default Admin Configuration

All prediction rules, Astro-GPT domain rules, PDF Book settings, CMS pages, users, and analytics are backed by an embedded **SQLite** database (`sql.js`) managed via **Knex.js** at:
- **Electron Desktop**: `<userData>/tutorials.sqlite` (persists across app updates)
- **Web / Docker**: `JYOTISH_DATA_DIR/tutorials.sqlite` (e.g. `/data/tutorials.sqlite`)

### Configure Default Admin Credentials

Edit **`server/adminConfig.js`** (or set environment variables `JYOTISH_ADMIN_USER` & `JYOTISH_ADMIN_PASS`):

```js
module.exports = {
  defaultUsername: process.env.JYOTISH_ADMIN_USER || 'admin',
  defaultPassword: process.env.JYOTISH_ADMIN_PASS || 'adminpass',
};
```

- **Admin Login**: Click **Admin Login** in the global app footer (or visit `/admin`) using `admin` / `adminpass`.
- **Prediction Data Manager (`src/components/admin/PredictionRulesManager.jsx`)**: View and update all 10 prediction & Astro-GPT categories (27 Nakshatras × 4 Padas, 12 Rashis, 12 Houses, 9 Planets & Remedies, 11 Life Topics, 4 Astro-GPT Domain Rules, 8 KP Topics, 9 Transit Notes, 9 Numerology Numbers, 8 Lo-Shu Planes) in English, Bengali, and Hindi.

### Core Prediction & Astro-GPT REST API Endpoints

- `POST /api/astro-gpt` — Personalized Vedic + KP + Knowledge Base consultation in `bn`, `hi`, or `en`
- `GET /api/prediction-rules` — Fetch all prediction & knowledge rules
- `PUT /api/prediction-rules/:id` — Update any rule in EN/BN/HI (Admin Bearer token)
- `POST /api/admin/login` — Authenticate and receive Bearer session token

---

## 10. Docker Deployment, Persistent Storage Volume & LLM SEO (`llms.txt`)

When launching **Jyotish Pro** as a Web Application via Docker, the SQLite database (`tutorials.sqlite` — storing Admin CMS pages, Prediction Rules, Astro-GPT Rules, Users, Analytics, and PDF Book Settings) **must** be mounted to a persistent volume at `/data` (`JYOTISH_DATA_DIR=/data`).

### Recommended Launch (Docker Compose — Auto Volume)

```bash
docker compose up -d --build
```

`docker-compose.yml` automatically creates a named persistent volume `jyotish_data:/data` and sets `JYOTISH_DATA_DIR=/data`. Your database persists across container restarts, rebuilds, and updates.

### Manual `docker run` with Persistent Storage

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
# Backup database from Docker volume
docker cp jyotish-web:/data/tutorials.sqlite ./tutorials-backup.sqlite

# Restore database into Docker volume
docker cp ./tutorials-backup.sqlite jyotish-web:/data/tutorials.sqlite
docker restart jyotish-web
```

### Search Engine & AI/LLM Crawler Endpoints

- **`/llms.txt`** (and `/lm.txt`) — Concise Markdown index for ChatGPT, Perplexity, Claude & Gemini crawlers
- **`/llms-full.txt`** — Full multilingual (EN/BN/HI) LLM index of all SSR pages and APIs
- **`/sitemap.xml`** — Dynamic XML sitemap covering all SSR app routes
- **`/robots.txt`** — Explicit crawler permissions (`GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`, `*`)
- **`/admin`** — Direct Admin CMS & PDF Book Maker portal

---

## 11. Knex.js Database, Migrations, Seeding & Dialect Switching

All backend persistence, schema migrations, and initial data seeding in **Jyotish Pro** are managed via **Knex.js** (`knex`).

### Default Database Engine (SQLite via `sql.js`)
- By default, Knex uses a custom SQLite client (`server/db/sqlJsKnexClient.js`) powered by `sql.js` (WebAssembly SQLite), requiring **zero native C++ compilation** across macOS, Windows, Linux, Electron, and Docker.
- Database file path: `JYOTISH_DATA_DIR/tutorials.sqlite` (defaults to `./data/tutorials.sqlite` locally or `/data/tutorials.sqlite` in Docker).

### Directory Structure
- `knexfile.js` — Root Knex configuration (development & production environments)
- `server/db/config.js` — Central developer database configuration (`dialect`, `sqlite.dbPath`, `connectionString`)
- `server/db/sqlJsKnexClient.js` — Custom Knex `Client_SQLite3` adapter for `sql.js`
- `server/db/migrations/001_initial_schema.js` — Knex schema migrations for all 12 simplified core tables (`admin_config`, `admin_sessions`, `prediction_rules`, `cms_pages`, `app_settings`, `sub_users`, `bug_reports`, `app_users`, `app_user_sessions`, `device_registry`, `profile_views`, `usage_events`)
- `server/db/seeders/001_initial_seed.js` — Knex idempotent master seeder (Super Admin `admin`/`adminpass`, Prediction & Astro-GPT Rules, SSR/SEO CMS Pages)
- `server/db/index.js` — Auto-runs `knex.migrate.latest()` and `knex.seed.run()` on server startup
- `server/db/cli.js` — CLI runner for manual migrations and seeds

### Manual Knex CLI Commands
```bash
npm run db:migrate                # Run pending Knex migrations
npm run db:seed                   # Run Knex seeders
node server/db/cli.js status      # Check completed & pending migrations
node server/db/cli.js rollback    # Rollback last migration batch
```

### Switching the Default Database Dialect (Developer Guide)
To migrate from SQLite (`sql.js`) to PostgreSQL, MySQL, or `better-sqlite3` in the future:
1. Install the target database driver (e.g., `npm install pg` or `npm install mysql2`).
2. Update `dialect` in `server/db/config.js` (or set environment variables):
```bash
export JYOTISH_DB_DIALECT=pg
export DATABASE_URL=postgres://user:password@localhost:5432/jyotish_pro
```
3. Run `npm run db:migrate && npm run db:seed` — all existing queries in `server/tutorialDb.js` use Knex QueryBuilder and work across dialects without rewriting SQL.

---

## 12. Recent Feature Updates & Section-by-Section Summary (v1.0.91 – v1.0.106)

### 12.1 Astro-GPT Personalized Consultation & Knowledge Engine (`v1.0.105` – `v1.0.106`)
- **`server/astroKnowledge.js`**: Added a trilingual (**Bengali `bn` · Hindi `hi` · English `en`**) deterministic Vedic + KP Knowledge Engine covering:
  - **12 Rashis (`RASHI_META`)**: Direction, distance tendency, spouse nature, and suited business/career sectors.
  - **9 Planets × 12 Houses (`108` combinations)**: Behavioral profile, career impact, and planetary remedies.
  - **27 Nakshatras × 4 Padas**: Integrated with `server/nakshatraData.js` for Pada-level Navamsha and Purushartha insights.
  - **Deep Life-Event Analyzers**:
    - **Job vs Business**: Evaluates 6th, 7th, 10th, 11th houses + Mercury/Saturn/Sun and recommends exact business sectors or job tracks.
    - **Loan & Debt Recovery**: Explains *why* debt occurred (6th/8th/12th/Mars/Rahu), *when* it clears (11th/2nd/9th Dasha windows), and *how* to clear it (financial + Mars/Mercury remedies).
    - **Home, Land & Vehicle**: Evaluates 4th house, Mars, Venus, and favorable acquisition windows.
    - **Marriage Deep Dive**: Covers *when* (Dasha + transit), *why delayed* (Saturn/Rahu/Manglik), *where & how far* (direction + distance), and *how* (love vs arranged + spouse traits).
- **`POST /api/astro-gpt`** (`server/server.js`): Computes chart context, applies live `prediction_rules` overrides from SQLite, and returns structured Markdown + follow-up suggestions without requiring any external AI API key.

### 12.2 Quick Astro-GPT Chat & Prashna Upgrade (`v1.0.105`)
- **`src/components/ai/QuickAstroChat.jsx`**: Added a floating **`✨ কুইক Astro-GPT চ্যাট`** button and slide-over split-drawer whenever a Kundali is open, allowing users to chat while keeping their Birth Chart, Houses, Planets, Dasha, and KP tabs visible.
- **`src/components/ai/AiChatView.jsx`**: Added a live chart snapshot in the sidebar and automatic fallback to `/api/astro-gpt` when no external LLM API key is configured (when an external LLM key is configured, the Knowledge Engine analysis is injected into the system prompt).
- **`src/components/classic/AskTab.jsx`**: Upgraded **প্রশ্ন জ্যোতিষ** with example chips for Loan/Debt, Home & Vehicle, Job vs Business, and Marriage Direction/Distance, calling `/api/astro-gpt` alongside `/api/ask`.

### 12.3 Tutorials Module Removal & Simplified Database (`v1.0.106`)
- **Removed Tutorials Module**: Removed `TutorialView.jsx`, `TutorialsCmsManager.jsx`, `TutorialEditorModal.jsx`, `src/data/tutorials.js`, `src/data/vargaTutorials.js`, `server/tutorialSeed.js`, `/api/tutorials/*` routes, `/tutorials` SSR routes, and the `tutorial` header menu item (`src/utils/menuConfig.js`).
- **Simplified Knex Schema**: Removed `tutorial_modules` and `tutorial_lessons` from `server/db/migrations/001_initial_schema.js`, `server/db/seeders/001_initial_seed.js`, and `server/tutorialDb.js`.
- **Default Admin Password**: Updated `server/adminConfig.js` default credentials to **`admin` / `adminpass`**.

### 12.4 Prediction & Knowledge Data Manager UI (`v1.0.106`)
- **`src/components/admin/PredictionRulesManager.jsx`**: Moved from `tutorial/` to `admin/`, added **Visual Category Overview Cards** at the top for all 10 categories (`nakshatra`, `rashi`, `house`, `planet`, `topic`, `astro_domain`, `kp_topic`, `transit`, `numerology`, `numerology_plane`), and added full EN/BN/HI editing for **12 Rashis (`rashi`)** and **4 Astro-GPT Domain Rules (`astro_domain`)**.

### 12.5 Admin Dashboard, User Tracking & Password Reset (`v1.0.96` – `v1.0.104`)
- **`src/components/admin/AdminDashboard.jsx`**: Renamed Overview to **📊 ড্যাশবোর্ড** with live KPIs separating **Frontend Registered Users**, **Backend Admins & Sub-Users**, and **Profile Views & Actions**.
- **`src/components/admin/AdminAnalyticsManager.jsx`**: Placed **🧾 ইউজার তালিকা (ফ্রন্টএন্ড ও ব্যাকএন্ড)** as the first/default sub-tab, capped **📋 অ্যাক্টিভিটি রিপোর্ট** to the latest 100 events, and enabled Admin password resets for both user types.
- **`src/components/modals/PasswordResetModal.jsx`**: Built a portal-rendered (`z-[9999]`) custom password reset modal with **🎲 জেনারেট**, show/hide, and copy controls, plus fixed dark-mode button hover contrast across admin and modal views.

### 12.6 PDF Book Maker, Global Footer & UI Polish (`v1.0.91` – `v1.0.101`)
- **`src/components/admin/PdfBookMaker.jsx`**: Added trilingual (`bn`/`hi`/`en`) localized book generation, search bar for saved chart loading, and fixed Yoga `()` formatting.
- **`src/App.jsx`, `src/components/layout/Sidebar.jsx`, `src/components/common/RashiTransitExplorer.jsx`**: Rendered `<Footer />` globally across all views, removed unnecessary sidebar scrollbars on birth-details quick charts, set `account` navbar item `visible: false` by default, and fixed Forecast Duration pill overflow.


## 13. v1.1.21 — 3D Astrology Matrices, Interactive Chart Popups & Live Graphical Astro-GPT

### 13.1 Complete Zero-Blank 398-Rule Knowledge Database (`001_initial_seed.js`)
- **`matrixRulesSeed.js`**: Added **144 Rashi × House (`rashi_house`)** rules (every Rashi `Mesh`–`Meen` placed in Houses `1`–`12` with character, good, moderate, and bad outcomes) and **108 Planet × House (`planet_house`)** rules (9 Planets × 12 Houses including `ownSignResult` and computed `aspectResult` / Drishti).
- **`problemRulesSeed.js`**: Added **24 Problem, Disease (Roga), Sorrow (Shoka), Indulgence (Bhoga), Struggle (Dukha), Debt (Rina), Dosha & Timing (`problem_matrix`)** rules covering all 12 Rashis plus 12 core affliction triggers with exact Dasha/Transit timing and Day/Tithi/Time cues.
- **`astroDomainRulesSeed.js`**: Expanded Astro-GPT rules from 4 to **16** (`astro_domain`), providing 12 House-by-House Vedic + KP harmonized rules (`house_1_self` – `house_12_foreign`) with `planetEffectRule` alongside the 4 domain rules.
- **Zero-Blank Guarantee & Live Backfill**: Populated all missing `house.note`, `topic`, and `kp_topic` fields in `server/constants.js` + `NATIVE_I18N_ADDITIONS` (`EN`/`BN`/`HI`), added `POST /api/admin/prediction-rules/backfill`, and restored the 4-Pada Tabbed UI inside `PredictionRulesManager.jsx`.

### 13.2 Interactive Chart Popups (`❓` Ask Astro-GPT) & Live Graphical Inspector
- **`NorthChart.jsx` & `NumeroMainTab.jsx`**: Clicking or hovering any house in Vedic/KP/Varga charts or any cell (`1–9`) in the Numerology Lo-Shu / Vedic 3×3 Grid opens a Good/Bad quick summary card with a **`❓ জিজ্ঞাসা করুন`** button that dispatches `jyotish:ask-ai` to open Astro-GPT directly on that specific house or number.
- **`AiChatView.jsx` Side-by-Side Graphical Inspector**: Added a live right-side panel (`md+` visible, toggleable on mobile) displaying interactive `NorthChart` (`D1`, `D9`, `D10`, `D4`, `D6`), **Vargottama (`D1=D9`)** planets, graphical **3×3 Lo-Shu Grid**, **KP Cusp Sub-Lord verdicts**, and a beginner-friendly source summary.

---

## 14. Live Web Search & Market Trends Grounding (`v1.1.1+`)

* **Versioning Scheme**: Starting from `v1.1.1`, releases increment as `1.1.1` → `1.1.2` → `1.1.3` ...
* **Backend Proxy (`server/webSearch.js`, `POST /api/web-search`)**:
  * Strips personal birth details (`stripPersonalInfo` + `buildSafeSearchQuery`) so only generic industry/domain/trend queries leave the device.
  * Supports **DuckDuckGo** (free, zero API key default), **Tavily**, **Serper.dev**, and **Brave Search** with a 15-minute TTL cache and 6s timeout (graceful offline fallback).
* **Developer Settings (`src/components/modals/DeveloperModal.jsx`)**:
  * Configure `webSearch.enabled`, `webSearch.provider`, `webSearch.region`, and optional `webSearch.apiKey`, with an inline `🔍 টেস্ট করুন` verification button.
* **Astro-GPT Cockpit (`src/components/ai/AiChatView.jsx`)**:
  * Includes a `🌐` live web grounding toggle, clickable source chips below assistant replies, and a 4-tab side inspector covering **18 Divisional Charts (`D1–D60`)**, **Current Transit Overview**, **KP Promise & 12 Cusps**, and **Interactive Numerology & Lo-Shu Grid**.

## 14. v1.1.22 — PDF Sanitizer, Full Markdown Renderer & Print Highlights
- Added `sanitizeAiProse(raw, targetLang)` in `src/components/admin/PdfBookMaker.jsx` to collapse degenerate word/phrase repetition loops, deduplicate repeated consecutive sentences and bullets, strip self-correction chatter (`সংশোধন:`, `অপেক্ষা করুন`), split inline `####`/`###` headings onto their own lines, and normalize common corrupt mixed-script tokens (`মEDITAশন`, `মeditation`, `হesitate`, `গuru`, `জupiter`, `চitra`, etc.).
- Replaced `aiTextToHtml` with a complete line-by-line Markdown-to-HTML renderer supporting `#`–`######` headings, Markdown tables (`<table class="book-table">`), ordered & unordered lists, blockquotes, horizontal rules, `**bold**`, `*italic*`, and inline code.
- Added crisp A4 print-friendly highlight styling for Yogas/Rajyogas (`mark.hl-yoga`), Dasha/Transit periods (`mark.hl-dasha`), and caution/favorable/remedy labels (`.lbl-warn`, `.lbl-good`, `.lbl-action`).
- Strengthened the chapter-generation system prompt to prevent repetition loops, self-correction chatter, mixed-script typos, and inline `#` headings.

## 15. v1.1.23 — Vite Bundle Chunk Splitting
- Expanded `manualChunks` in `vite.config.js` to split `admin-pdf` (`PdfBookMaker`), `admin`, `ai-chat`, `astro-modes` (KP, Numerology, Matchmaking), and `vendor-deps` out of the main `index` chunk to eliminate the `> 700 kB` minification warning and improve caching/load performance.

## 16. v1.1.24 — Complete Markdown Syntax Support in PDF Renderer
- Added support for `~~strikethrough~~`, `+` unordered bullets, fenced code blocks (`` ``` ``), safe Markdown links (`[label](https://...)`), underscore italic (`_text_`), bold-wrapped headings (`**#### Title**`), and multiline `**bold**` / `*italic*` spans inside paragraphs in `PdfBookMaker.jsx`.
- Added matching print CSS rules for `.md-pre`, `.md-link`, and `<del>`.

## 17. v1.1.25 — PDF Generation Stop/Cancel & Two-Step Generate/Download UX
- Added `AbortSignal` support to `sendAiChatRequest` in `src/utils/aiProviders.js`.
- Added **Stop/Cancel (`⏹ প্রসেস থামান`)** button in `PdfBookMaker.jsx` (header and live progress bar) using `pdfCancelRef` + `AbortController` so long PDF runs can be stopped immediately and restarted cleanly.
- Split actions into **`✨ PDF বুক জেনারেট করুন`** (generate & save to library, revealing a green ready-to-download bar) and **`⬇ জেনারেট ও ডাউনলোড`** (one-click generate + print/PDF).

## 18. v1.1.26 — Background PDF Job Store with Pause, Resume & Stop
- Added `src/utils/pdfJobStore.js` singleton store so PDF book generation continues in the background across Admin tab switches and remounts, preserving progress, thinking trace, token/cache stats, and completed book output.
- Added full **Pause (`⏸ পজ করুন`)**, **Resume (`▶ চালু করুন`)**, and **Stop (`⏹ স্টপ করুন`)** controls using an async wait queue (0 tokens spent while paused) and immediate `AbortController` cancellation.
- Added a live sidebar status card in `AdminDashboard.jsx` showing progress percentage and quick Pause/Resume/Stop/Return controls from any Admin tab.

## 19. v1.1.27 — AI Self-Testing & Bug Fix Scanner
- Added `server/selfScanner.js` scanning `prediction_rules`, `pdf_books`, `src/locales/en.js`, `src/locales/hi.js`, and all JS/JSX files across `src/` and `server/` for missing/English-in-Bengali translations, duplicate keys, hardcoded secret patterns, `debugger` statements, `FIXME`/`BUG` comments, and oversized modules.
- Added admin-protected routes `POST /api/admin/scanner/scan` and `POST /api/admin/scanner/apply-fix` (strict single-row approval: updates only the exact approved field/file match, never extra changes).
- Added `src/components/admin/AdminBugScanner.jsx` (`🩺 AI বাগ স্ক্যানার` tab in `AdminDashboard.jsx`) with AI provider/model selector, live scanning report table, `HIGH_RISK` / `WARNING` / `STANDARD` severity flags, inline editable Bengali translation suggestions, per-row AI assist, and Accept/Dismiss controls.

## 20. v1.1.28 — Full 3-Language (BN/HI/EN) Scanner & Persistent AI Selection
- Upgraded `server/selfScanner.js` to cross-check `bn`, `hi`, and `en` across both SQLite `prediction_rules` (`i18n.bn` & `i18n.hi`) and UI locale files (`src/locales/en.js` & `src/locales/hi.js` pair arrays).
- Added `locale_add`, `locale_update`, and `prediction_rule_i18n` single-row approved fixes in `applySingleFix`.
- Persisted last-used AI Provider & Model in `AdminBugScanner.jsx` (`jyotish.scannerAiSelection.v1`) and added `BN` / `HI` / `EN` filter pills.

## 21. v1.1.29 — Full Scanner UI Localization (BN/EN/HI) & Color-Coded Diff Modal
- Added 60 complete English & Hindi translation pairs for the entire `AdminBugScanner` UI in `src/locales/en.js` and `src/locales/hi.js` so switching language cleanly translates every header, label, filter, report column, button, and modal.
- Added a **Color-Coded Diff Preview Modal** (`👁 ডিফ দেখুন`) displaying exact **red (`−` Before)** vs **green (`+` After)** changes with inline editing, AI Suggest, and single-row Approve & Apply controls.

## 22. v1.1.30 — Complete Client-Side URL Routing (Admin & Frontend)
- Completed `ROUTE_MAP` in `src/utils/routes.js` for every frontend module (fixed `/vedic/vargas` → `tab: 'varga'`, added `/vedic/varga`, `/vedic/extra`, `/vedic/ashtakavarga`, `/vedic/transit`, and `/numerology/match`).
- Added `ADMIN_ROUTE_MAP`, `adminPathForTab`, and `matchAdminTab` covering every Admin Dashboard section (`/admin/overview`, `/admin/pages`, `/admin/predictions`, `/admin/pdf`, `/admin/backup`, `/admin/settings`, `/admin/developer`, `/admin/bugs`, `/admin/scanner`, `/admin/analytics`, `/admin/users`).
- Updated `AdminDashboard.jsx` to initialize tab from URL, push history URLs on tab change, and support browser Back/Forward (`popstate`) — pure SPA routing with zero SSR needed.

## 23. v1.1.31 — CI Dependency Fix (`@peculiar/json-schema` 404 & Node 22)
- Added `"overrides": { "@peculiar/json-schema": "1.1.12" }` in `package.json` and fixed the broken `1.1.13` tarball URL in `package-lock.json` that returned HTTP 404 from npm registry.
- Aligned `engines.node` to `>=22.12.0` to match `@electron/rebuild@4.2.1`.
- Updated `.github/workflows/release.yml` to run `npm install --no-audit --no-fund` cleanly without failing on lockfile drift.
