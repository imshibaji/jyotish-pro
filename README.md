# JyotishPro (`v1.1.31`) — Quick Setup, Run & Test Guide

Vedic Astrology (Parashari), KP (Krishnamurti Paddhati), Numerology (Lo Shu & Vedic), Matchmaking, PDF Book Maker, and **Personalized Astro-GPT (`BN · HI · EN`)** application powered by **Electron**, **Vite**, **React 18**, **Tailwind CSS v4**, **Express 5**, **Knex.js (`sql.js`)**, and **Swiss Ephemeris (`sweph`)**.

---

## Step 1: Prerequisites

- **Node.js**: `>= 20` (LTS recommended)
- **npm**: `>= 9`
- **Optional**: Docker & Docker Compose (for containerized web deployment)

---

## Step 2: Package Installation & Database Setup

```bash
# 1. Install all dependencies
npm install

# 2. (Optional) Run Knex migrations & seeders manually
# Note: The server also runs migrations and seeders automatically on startup.
npm run db:migrate
npm run db:seed
```

### Default Admin Credentials
- **URL / Button**: Click **Admin Login** in the app footer (or visit `/admin` in Web mode)
- **Username**: `admin` (override via `JYOTISH_ADMIN_USER`)
- **Password**: `adminpass` (override via `JYOTISH_ADMIN_PASS` or `server/adminConfig.js`)

---

## Step 3: Running in Development & Production

### A. Development Mode (Electron + Vite HMR + Express)
```bash
npm run dev
```

### B. Web Application Mode (Build + Express Server)
```bash
npm run start:web
# Serves React UI + REST API + /admin + /api/astro-gpt + /mcp
```
- Standalone API/Web server only (after `npm run build`):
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
# Build and start with persistent SQLite volume (/data)
docker compose up -d --build

# View logs
docker compose logs -f

# Stop container
docker compose down
```

### F. MCP Server (AI Tool Integration)
```bash
npm run mcp
```

---

## Step 4: Testing Commands (Unit, Integrity, UI & DB)

### 1. Run Complete Backend & Integrity Test Suite
```bash
npm test
```
This executes all 6 test suites sequentially:
```bash
node test/e2e-integrity.test.js
node test/kp-subtable.test.js
node test/kp-chart.test.js
node test/kp-timing.test.js
node test/kp-horary.test.js
node test/numerology-match.test.js
```

### 2. Run Electron Headless UI E2E Test (Linux `xvfb`)
```bash
npm run test:ui
```

### 3. Database Migration & Health Commands
```bash
# Check Knex migration status
node server/db/cli.js status

# Rollback last migration batch
node server/db/cli.js rollback

# Verify running web server health endpoint
curl http://127.0.0.1:3456/health
```

---

## Step 5: Updated Version Highlights (`v1.0.83 – v1.0.107`)

| Version | Key Updates |
|---|---|
| **`v1.0.107`** | Expanded `prediction_rules` to **398 zero-blank trilingual rules** (`EN`/`BN`/`HI`) adding **144 Rashi×House**, **108 Planet×House (Own Sign & Drishti)**, **24 Problem/Disease/Debt/Dosha/Timing**, and **16 Astro-GPT House+Domain** rules; restored 4-Pada tabs in Admin Edit Modal + added live DB Backfill button; added interactive House & Lo-Shu hover/tap Good/Bad popups with `❓` Ask Astro-GPT direct chat; added side-by-side Graphical Charts (D1/D9/D10/D4/D6, Vargottama, Lo-Shu Grid, KP Verdict) in Astro-GPT. |
| **`v1.0.106`** | Removed Tutorials module completely; simplified Knex SQLite schema to 12 core tables; added 12 Rashis & 4 Astro-GPT Domain Rules into Admin `PredictionRulesManager` with Visual Category Overview Cards; set default admin password to `adminpass`; fixed `Dockerfile` & `DEVELOPER_GUIDE.md` Section 12. |
| **`v1.0.105`** | Added `server/astroKnowledge.js` (`BN · HI · EN`) + `POST /api/astro-gpt` offline-capable Knowledge Engine (12 Rashis, 9×12 Planet-House matrix, 27×4 Nakshatras, Job vs Business sectors, Loan/Debt why/when/how, Property/Vehicle, Marriage timing/direction/distance/type); added floating `QuickAstroChat.jsx` split-drawer & upgraded `AskTab.jsx` / `AiChatView.jsx`. |
| **`v1.0.102 – 1.0.104`** | Added portal-rendered `PasswordResetModal.jsx` with password generator & copy; moved **Users List (Frontend & Backend)** to first/default sub-tab in `AdminAnalyticsManager.jsx`; fixed dark-mode button hover contrast. |
| **`v1.0.96 – 1.0.101`** | Upgraded Admin **📊 ড্যাশবোর্ড** with live KPIs (Frontend Users vs Backend Sub-Admins, Profile Views & Actions), 100-event Activity Report cap, global `<Footer />` across all routes, and Forecast Duration UI fix. |
| **`v1.0.91 – 1.0.95`** | Trilingual PDF Book Maker (`bn`/`hi`/`en`) with saved chart search bar; trilingual App Settings & DB-managed Header/Mode menus; `account` menu hidden by default; sidebar scrollbar removed. |
| **`v1.0.83 – 1.0.90`** | Migrated database layer to **Knex.js** (`sql.js` default, dialect-switchable); added zero-dependency SMTP mailer (`server/smtpMailer.js`), SQLite Bug Tracker, and Frontend User Auth + Device/Usage Tracking. |

---

## Project Structure

- `main.js` / `preload.js` — Electron main process & context-isolated IPC bridge (`window.desktop`)
- `server/server.js` — Express 5 REST API (`/api/ask`, `/api/astro-gpt`, `/api/life-report`, `/api/kp/*`, `/api/numerology*`, `/api/admin/*`)
- `server/astroKnowledge.js` — Trilingual (`bn`, `hi`, `en`) Astro-GPT Knowledge Engine
- `server/db/` — Knex.js configuration, `sql.js` adapter, migrations (`001_initial_schema.js`), and seeders (`001_initial_seed.js`)
- `src/components/ai/` — `QuickAstroChat.jsx` (floating split-drawer) & `AiChatView.jsx`
- `src/components/admin/` — `AdminDashboard.jsx`, `PredictionRulesManager.jsx`, `PdfBookMaker.jsx`, `AdminAnalyticsManager.jsx`, `AdminUsersManager.jsx`, `AdminSettingsManager.jsx`, `AdminBugsManager.jsx`, `FrontendCmsManager.jsx`
- `src/components/classic/`, `kp/`, `numerology/`, `matchmaking/` — Astrology calculation & UI tabs

For full architecture, database dialect switching, and release pipeline details, see **[`DEVELOPER_GUIDE.md`](./DEVELOPER_GUIDE.md)**.
