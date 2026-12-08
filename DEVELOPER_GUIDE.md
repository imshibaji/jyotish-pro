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

## 9. SQLite Tutorial CMS & Default Admin Configuration

The **Jyotish Learning Academy** is backed by an embedded **SQLite** database (`sql.js`) stored at:
- **Electron Desktop**: `<userData>/tutorials.sqlite` (persists across app updates)
- **Web / Docker**: `server/data/tutorials.sqlite`

### Configure Default Admin Credentials

Edit **`server/adminConfig.js`** (or set environment variables `JYOTISH_ADMIN_USER` & `JYOTISH_ADMIN_PASS`):

```js
module.exports = {
  defaultUsername: process.env.JYOTISH_ADMIN_USER || 'admin',
  defaultPassword: process.env.JYOTISH_ADMIN_PASS || 'jyotish@admin',
};
```

- **Guest Users**: Can browse all tutorials, read lessons in English/Bengali/Hindi, inspect attached North Indian Charts, and track personal progress (read-only).
- **Admin Users**: Click **Admin Login** in the app footer to create modules/lessons, edit multilingual content, attach/customize North Indian Charts (planets, houses, Nakshatra, Pada, house notes), reorder menu items (`↑`/`↓`), or delete entries.

### Tutorial REST API Endpoints

- `GET /api/tutorials` — Fetch all modules and lessons ordered by `sort_order` and `step_order`
- `POST /api/admin/login` — Authenticate and receive Bearer session token
- `POST/PUT/DELETE /api/tutorials/modules` & `/api/tutorials/modules/reorder` (Admin Bearer token)
- `POST/PUT/DELETE /api/tutorials/lessons` & `/api/tutorials/lessons/reorder` (Admin Bearer token)

---

## 10. Docker Deployment, Persistent Storage Volume & LLM SEO (`llms.txt`)

When launching **Jyotish Pro** as a Web Application via Docker, the SQLite database (`tutorials.sqlite` — storing Admin CMS pages, Prediction Rules, Tutorials, and PDF Book Settings) **must** be mounted to a persistent volume at `/data` (`JYOTISH_DATA_DIR=/data`).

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
- **`/llms-full.txt`** — Full multilingual (EN/BN/HI) LLM index of all SSR pages, tutorials, and APIs
- **`/sitemap.xml`** — Dynamic XML sitemap covering all 19 SSR app routes and all tutorial lessons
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
- `server/db/migrations/001_initial_schema.js` — Knex schema migrations for all 14 tables (`admin_config`, `admin_sessions`, `tutorial_modules`, `tutorial_lessons`, `prediction_rules`, `cms_pages`, `app_settings`, `sub_users`, `bug_reports`, `app_users`, `app_user_sessions`, `device_registry`, `profile_views`, `usage_events`)
- `server/db/seeders/001_initial_seed.js` — Knex idempotent master seeder (Super Admin, Tutorials, Prediction Rules, SSR/SEO CMS Pages)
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
