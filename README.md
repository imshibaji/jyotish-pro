# JyotishPro Desktop (Electron + Vite + React)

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
