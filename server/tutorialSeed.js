// =====================================================================
//  server/tutorialSeed.js — Initial SQLite Seed Data from src/data/*
// =====================================================================
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function getSeedModules() {
  const vargaPath = path.resolve(__dirname, '..', 'src', 'data', 'vargaTutorials.js');
  const tutPath = path.resolve(__dirname, '..', 'src', 'data', 'tutorials.js');

  const vargaSrc = fs
    .readFileSync(vargaPath, 'utf8')
    .replace('export const VARGA_TUTORIAL_MODULE', 'const VARGA_TUTORIAL_MODULE');
  const tutSrc = fs
    .readFileSync(tutPath, 'utf8')
    .replace("import { VARGA_TUTORIAL_MODULE } from './vargaTutorials';", '')
    .replace('export const TUTORIAL_MODULES', 'const TUTORIAL_MODULES');

  const ctx = {};
  vm.runInNewContext(`${vargaSrc}\n${tutSrc}\nthis.mods = TUTORIAL_MODULES;`, ctx);
  const mods = Array.isArray(ctx.mods) ? ctx.mods.filter(Boolean) : [];

  // Attach sample interactive North Indian charts to key lessons for immediate visual learning
  for (const mod of mods) {
    for (const les of mod.lessons || []) {
      if (les.id === 'vedic-rashis' || les.id === 'varga-d1') {
        les.chart = {
          lagnaRashi: 1,
          label: 'Sample Mesh Lagna (D-1)',
          planets: [
            { name: 'Surya', house: 1, degree: 14.5, retro: false, nakshatra: 'Bharani', pada: 1 },
            { name: 'Chandra', house: 2, degree: 8.2, retro: false, nakshatra: 'Krittika', pada: 4 },
            { name: 'Guru', house: 4, degree: 19.1, retro: false, nakshatra: 'Ashlesha', pada: 1 },
            { name: 'Shukra', house: 7, degree: 22.0, retro: false, nakshatra: 'Vishakha', pada: 1 },
            { name: 'Shani', house: 10, degree: 11.4, retro: false, nakshatra: 'Shravana', pada: 1 },
            { name: 'Mangal', house: 10, degree: 25.8, retro: false, nakshatra: 'Dhanishta', pada: 1 },
          ],
          houseNotes: {
            1: 'Lagna (Mesh) — Body, personality, self-expression',
            4: 'Guru Exalted in Kark — Happiness, property & education',
            7: 'Shukra in Tula (Swakshetra) — Marriage & partnership',
            10: 'Mangal Exalted + Shani in Makar — Strong career & karma',
          },
        };
      }
      if (les.id === 'varga-d9') {
        les.chart = {
          lagnaRashi: 7,
          label: 'Sample Tula Navamsha (D-9)',
          planets: [
            { name: 'Shukra', house: 1, degree: 12.0, retro: false, nakshatra: 'Swati', pada: 2 },
            { name: 'Guru', house: 5, degree: 16.4, retro: false, nakshatra: 'Shatabhisha', pada: 3 },
            { name: 'Chandra', house: 7, degree: 5.5, retro: false, nakshatra: 'Ashwini', pada: 2 },
          ],
          houseNotes: {
            1: 'Tula Lagna with Shukra — Strong marriage dignity',
            5: 'Guru in 5th — Wisdom, dharma & blessings',
          },
        };
      }
    }
  }

  return mods;
}

module.exports = { getSeedModules };
