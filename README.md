# Jyotish Desktop (Electron + Vite + React)

Vedic Astrology (Parashari), KP (Krishnamurti Paddhati), Numerology (Lo Shu & Vedic), and Matchmaking desktop application powered by **Electron**, **Vite**, **React 18**, **Tailwind CSS**, and **Express + Swiss Ephemeris**.

## Project Structure

- `main.js` — Electron main process (starts internal Express API server, loads Vite dev server in `dev` or `dist/` in production, handles IPC for profiles, settings, and PDF export)
- `preload.js` — Context-isolated IPC bridge (`window.desktop`)
- `server/` — Express API server & astrology calculation engine (`sweph`, KP, Numerology, Matchmaking, i18n)
- `src/` — React 18 + Tailwind CSS frontend
  - `api/client.js` — Centralized API client
  - `context/` — `ThemeContext`, `I18nContext`, `AppContext`
  - `utils/` — `constants.js`, `varga.js`, `i18n.js`
  - `components/common/` — `NorthChart.jsx` (pure React SVG), `UiPrimitives.jsx`, `PlaceSearchField.jsx`
  - `components/layout/` — `Header.jsx`, `Sidebar.jsx`, `ModeTabs.jsx`, `SubTabs.jsx`, `PrintHeader.jsx`
  - `components/classic/` — Classic Vedic tabs (`ChartTab`, `VargaTab`, `VedicExtraTab`, `AshtakavargaTab`, `HousesTab`, `PlanetsTab`, `DashaTab`, `TransitTab`, `PredictTab`, `AskTab`)
  - `components/kp/` — KP Astrology tabs (`KpChartTab`, `KpSigTab`, `KpPredictTab`, `KpDashaTab`, `KpHoraryTab`)
  - `components/numerology/` — Numerology tabs (`NumeroMainTab`, `NumeroNameTab`, `NumeroMatchTab`)
  - `components/matchmaking/` — Matchmaking tab (`MatchMainTab`)

## Getting Started

```bash
npm install
```

### Development (Vite HMR + Electron)
```bash
npm run dev
```

### Production Build & Run
```bash
npm run build
npm start
```

### Package Desktop Installer
```bash
npm run dist
```
---

## Troubleshooting App Launch Issues (Quick Fix Syntax)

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