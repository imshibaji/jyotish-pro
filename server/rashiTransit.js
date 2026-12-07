// =====================================================================
//  server/rashiTransit.js — Instant 12-Rashi Parashari & KP Live Transit
//  Supports custom start date, place, and forecast range (1m, 3m, 6m, 1y)
// =====================================================================
const moment = require('moment-timezone');
const { RASHI_NAMES, RASHI_LORD, GOCHAR_GOOD, KP_TOPICS } = require('./constants');
const { toJD, computeChart, houseFrom } = require('./functions');
const kp = require('./kp');

const DEFAULT_LOC = {
  name: 'Kolkata',
  latitude: 22.5726,
  longitude: 88.3639,
  timezone: 'Asia/Kolkata',
};

const PARASHARI_GOOD_NOTES = {
  Surya: 'Sun in a favorable house boosts confidence, authority, and recognition.',
  Chandra: 'Moon in a favorable house supports mental peace and emotional balance.',
  Mangal: 'Mars in a favorable house gives energy, courage, and victory over obstacles.',
  Budha: 'Mercury in a favorable house sharpens intellect, communication, and trade.',
  Guru: 'Jupiter in a favorable house brings wisdom, luck, growth, and financial support.',
  Shukra: 'Venus in a favorable house enhances comfort, harmony, and relationships.',
  Shani: 'Saturn in a favorable house rewards steady hard work and long-term gains.',
  Rahu: 'Rahu in a favorable house brings sudden opportunities and bold breakthroughs.',
  Ketu: 'Ketu in a favorable house supports focus, research, and spiritual insight.',
};

const PARASHARI_MODERATE_NOTES = {
  Surya: 'Mixed authority & workload — steady effort keeps recognition balanced.',
  Chandra: 'Neutral emotional pace — routine rest keeps mood steady.',
  Mangal: 'Moderate drive — channel energy into planned tasks rather than debates.',
  Budha: 'Average communication flow — review details before key agreements.',
  Guru: 'Gradual growth — patience and steady learning bring quiet progress.',
  Shukra: 'Balanced comfort & ties — avoid overspending while enjoying simple joys.',
  Shani: 'Steady discipline — consistent work prevents delays.',
  Rahu: 'Mixed ambition — stay grounded and verify plans carefully.',
  Ketu: 'Reflective phase — balance quiet introspection with daily duties.',
};

const PARASHARI_BAD_NOTES = {
  Surya: 'Sun in a challenging house: avoid ego clashes and take care of vitality.',
  Chandra: 'Moon in a challenging house: guard against restlessness and hasty decisions.',
  Mangal: 'Mars in a challenging house: control anger and avoid unnecessary conflicts.',
  Budha: 'Mercury in a challenging house: double-check finances and communication.',
  Guru: 'Jupiter in a challenging house: plan expenses carefully and stay patient.',
  Shukra: 'Venus in a challenging house: maintain patience in relationships and spending.',
  Shani: 'Saturn in a challenging house: expect slower progress; stay disciplined.',
  Rahu: 'Rahu in a challenging house: avoid shortcuts and watch for confusion.',
  Ketu: 'Ketu in a challenging house: avoid detachment or neglecting routine duties.',
};

function sadeSatiForRashi(saturnHouse) {
  if (saturnHouse === 12) return { active: true, code: 'sade_sati_1', label: 'Sade Sati — Rising Phase (12th from Moon)' };
  if (saturnHouse === 1) return { active: true, code: 'sade_sati_2', label: 'Sade Sati — Peak Phase (Over Moon Sign)' };
  if (saturnHouse === 2) return { active: true, code: 'sade_sati_3', label: 'Sade Sati — Setting Phase (2nd from Moon)' };
  if (saturnHouse === 4) return { active: true, code: 'dhaiya_4', label: 'Kantaka Shani / Dhaiya (4th from Moon)' };
  if (saturnHouse === 8) return { active: true, code: 'dhaiya_8', label: 'Ashtama Shani / Dhaiya (8th from Moon)' };
  return { active: false, code: 'none', label: 'No Sade Sati or Dhaiya currently' };
}

function buildSteps(startMoment, range) {
  const steps = [];
  if (range === '1d') {
    steps.push({
      label: startMoment.format('ddd, MMM D, YYYY'),
      isDaily: true,
      moment: startMoment.clone().hour(12).minute(0).second(0),
    });
    return steps;
  }
  if (range === '7d' || range === '1m') {
    const daysCount = range === '7d' ? 7 : startMoment.daysInMonth();
    for (let i = 0; i < daysCount; i++) {
      const d = startMoment.clone().add(i, 'days').hour(12).minute(0).second(0);
      steps.push({
        label: d.format('ddd, MMM D'),
        isDaily: true,
        moment: d,
      });
    }
    return steps;
  }
  const count = range === '3m' ? 3 : range === '1y' ? 12 : 6;
  for (let i = 0; i < count; i++) {
    const m = startMoment.clone().add(i, 'months').date(15).hour(12).minute(0).second(0);
    steps.push({
      label: startMoment.clone().add(i, 'months').format('MMM YYYY'),
      isDaily: false,
      moment: m,
    });
  }
  return steps;
}

function stepHighlightsForRashi(bodies, rIdx, isDaily = false) {
  const highlights = [];
  if (isDaily && bodies.Chandra) {
    const chH = houseFrom(bodies.Chandra.rashiIdx, rIdx);
    if (GOCHAR_GOOD.Chandra.includes(chH)) {
      highlights.push({ tone: 'good', text: 'Moon brings positive mood, clarity, and smooth daily progress.' });
    } else if ([4, 8, 12].includes(chH)) {
      highlights.push({ tone: 'bad', text: 'Moon advises patience today; avoid impulsive decisions or stress.' });
    } else {
      highlights.push({ tone: 'good', text: 'Moon supports steady routine, family focus, and calm thinking.' });
    }
  }
  const gH = houseFrom(bodies.Guru.rashiIdx, rIdx);
  const sH = houseFrom(bodies.Shani.rashiIdx, rIdx);
  const suH = houseFrom(bodies.Surya.rashiIdx, rIdx);
  const maH = houseFrom(bodies.Mangal.rashiIdx, rIdx);
  const veH = houseFrom(bodies.Shukra.rashiIdx, rIdx);

  if (GOCHAR_GOOD.Guru.includes(gH)) {
    highlights.push({ tone: 'good', text: 'Jupiter supports fortune, finances, and career growth.' });
  } else if ([6, 8, 12].includes(gH)) {
    highlights.push({ tone: 'bad', text: 'Jupiter in a testing house: manage expenses and stay patient.' });
  }

  if (GOCHAR_GOOD.Shani.includes(sH)) {
    highlights.push({ tone: 'good', text: 'Saturn favors steady progress, discipline, and gains.' });
  } else if ([1, 4, 8, 12].includes(sH)) {
    highlights.push({ tone: 'bad', text: 'Saturn brings extra workload or delays; stick to routine.' });
  }

  if (GOCHAR_GOOD.Surya.includes(suH)) {
    highlights.push({ tone: 'good', text: 'Sun boosts confidence, authority, and workplace recognition.' });
  }
  if (GOCHAR_GOOD.Mangal.includes(maH)) {
    highlights.push({ tone: 'good', text: 'Mars gives strong energy, drive, and success over rivals.' });
  } else if ([1, 4, 7, 8, 12].includes(maH)) {
    highlights.push({ tone: 'bad', text: 'Mars advises controlling anger and avoiding hasty risks.' });
  }
  if (GOCHAR_GOOD.Shukra.includes(veH)) {
    highlights.push({ tone: 'good', text: 'Venus brings harmony in relationships and comfort.' });
  }

  return highlights.slice(0, 4);
}

function computeRashiTransit(opts = {}) {
  const loc = {
    name: opts.city || DEFAULT_LOC.name,
    latitude: Number(opts.lat) || DEFAULT_LOC.latitude,
    longitude: Number(opts.lng) || DEFAULT_LOC.longitude,
    timezone: opts.tz || DEFAULT_LOC.timezone,
  };

  const startMoment = opts.date && /^\d{4}-\d{2}-\d{2}$/.test(opts.date)
    ? moment.tz(opts.date, 'YYYY-MM-DD', loc.timezone).hour(12).minute(0).second(0)
    : moment.tz(loc.timezone);

  const range = ['1d', '7d', '1m', '3m', '6m', '1y'].includes(opts.range) ? opts.range : '6m';
  const nowMs = startMoment.valueOf();

  // 1. Parashari (Lahiri) sky at start date
  const natalChart = computeChart(toJD(startMoment), loc.latitude, loc.longitude);

  // 2. KP sky (Star-Lord, Sub-Lord, and Ruling Planets)
  const kpSt = kp.kpSettings({ ayanamsa: opts.ayanamsa || 'kp', node: opts.node || 'mean' });
  const kpSky = kp.computeKPChart(kp.jdFromMs(nowMs), loc.latitude, loc.longitude, kpSt);
  const rp = kp.rulingPlanets(nowMs, loc.latitude, loc.longitude, loc.timezone, kpSt);
  const kpPlanetMap = kpSky.planets;

  // 3. Precompute ephemeris for each step in the chosen range (1m / 3m / 6m / 1y)
  const steps = buildSteps(startMoment, range).map((st) => ({
    label: st.label,
    isDaily: Boolean(st.isDaily),
    chart: computeChart(toJD(st.moment), loc.latitude, loc.longitude),
  }));

  const rashis = RASHI_NAMES.map((rashiName, rIdx) => {
    const pRows = [];
    const good = [];
    const bad = [];
    let favCount = 0;

    for (const [pName, b] of Object.entries(natalChart.bodies)) {
      const h = houseFrom(b.rashiIdx, rIdx);
      const fav = (GOCHAR_GOOD[pName] || []).includes(h);
      if (fav) {
        favCount++;
        good.push({ planet: pName, house: h, note: PARASHARI_GOOD_NOTES[pName] });
      } else if (['Guru', 'Shani', 'Rahu', 'Ketu', 'Mangal'].includes(pName) || [6, 8, 12].includes(h)) {
        bad.push({ planet: pName, house: h, note: PARASHARI_BAD_NOTES[pName] });
      }
      pRows.push({
        planet: pName,
        rashi: RASHI_NAMES[b.rashiIdx],
        degree: `${(b.lon % 30).toFixed(2)}°`,
        houseFromRashi: h,
        motion: b.retro ? 'Retrograde' : 'Direct',
        favorable: fav,
      });
    }

    const shaniRow = pRows.find((x) => x.planet === 'Shani');
    const sadeSati = sadeSatiForRashi(shaniRow ? shaniRow.houseFromRashi : 0);

    const overallCode = favCount >= 5 ? 'favorable' : favCount >= 3 ? 'mixed' : 'challenging';
    const overall =
      overallCode === 'favorable'
        ? 'Generally favorable period'
        : overallCode === 'mixed'
        ? 'Mixed results during this period'
        : 'Somewhat challenging period; patience needed';

    // Step-by-step forecast timeline for this Rashi
    const timeline = steps.map((st) => {
      const bodies = st.chart.bodies;
      let stepFav = 0;
      for (const [pName, b] of Object.entries(bodies)) {
        if ((GOCHAR_GOOD[pName] || []).includes(houseFrom(b.rashiIdx, rIdx))) stepFav++;
      }
      const stepCode = stepFav >= 5 ? 'favorable' : stepFav >= 3 ? 'mixed' : 'challenging';
      const stepOverall =
        stepCode === 'favorable'
          ? 'Favorable'
          : stepCode === 'mixed'
          ? 'Mixed'
          : 'Time for Patience';

      return {
        label: st.label,
        isDaily: st.isDaily,
        favorableCount: `${stepFav}/9`,
        overallCode: stepCode,
        overall: stepOverall,
        moonRashi: RASHI_NAMES[bodies.Chandra.rashiIdx],
        moonNakshatra: bodies.Chandra.nakshatra,
        chandraHouse: houseFrom(bodies.Chandra.rashiIdx, rIdx),
        guruHouse: houseFrom(bodies.Guru.rashiIdx, rIdx),
        shaniHouse: houseFrom(bodies.Shani.rashiIdx, rIdx),
        suryaHouse: houseFrom(bodies.Surya.rashiIdx, rIdx),
        mangalHouse: houseFrom(bodies.Mangal.rashiIdx, rIdx),
        highlights: stepHighlightsForRashi(bodies, rIdx, st.isDaily),
      };
    });

    // KP Transit Process analysis from rIdx
    const kpRows = Object.entries(kpPlanetMap).map(([pName, pData]) => {
      const h = houseFrom(pData.rashiIdx, rIdx);
      const starData = kpPlanetMap[pData.starLord];
      const subData = kpPlanetMap[pData.subLord];
      const starHouse = starData ? houseFrom(starData.rashiIdx, rIdx) : h;
      const subHouse = subData ? houseFrom(subData.rashiIdx, rIdx) : h;
      return {
        planet: pName,
        rashi: RASHI_NAMES[pData.rashiIdx],
        degree: `${(pData.lon % 30).toFixed(2)}°`,
        houseFromRashi: h,
        starLord: pData.starLord,
        starLordHouse: starHouse,
        subLord: pData.subLord,
        subLordHouse: subHouse,
        motion: pData.retro ? 'Retrograde' : 'Direct',
      };
    });

    const topicOutlook = Object.entries(KP_TOPICS).map(([key, cfg]) => {
      const favPlanets = [];
      const badPlanets = [];
      const mixedPlanets = [];

      for (const kr of kpRows) {
        const starGood = cfg.good.includes(kr.starLordHouse);
        const starBad = cfg.bad.includes(kr.starLordHouse);
        const subGood = cfg.good.includes(kr.subLordHouse);
        const subBad = cfg.bad.includes(kr.subLordHouse);

        if (starGood && !subBad) favPlanets.push(kr.planet);
        else if ((starGood && subBad) || (starBad && subGood)) mixedPlanets.push(kr.planet);
        else if (starBad || subBad) badPlanets.push(kr.planet);
      }

      let code = 'mixed';
      let verdict = 'Mixed';
      if (favPlanets.length >= 2 && favPlanets.length >= badPlanets.length) {
        code = 'favorable';
        verdict = 'Favorable';
      } else if (badPlanets.length > favPlanets.length + 1) {
        code = 'challenging';
        verdict = 'Time for Patience';
      }

      return {
        topic: key,
        label: cfg.label,
        code,
        verdict,
        favPlanets,
        mixedPlanets,
        badPlanets,
        goodHouses: cfg.good,
        badHouses: cfg.bad,
      };
    });

    return {
      idx: rIdx,
      name: rashiName,
      lord: RASHI_LORD[rIdx],
      favorableCount: `${favCount}/9`,
      overallCode,
      overall,
      sadeSati,
      timeline,
      parashari: {
        planets: pRows,
        good,
        bad,
      },
      kp: {
        planets: kpRows,
        topicOutlook,
      },
    };
  });

  return {
    asOf: startMoment.format('YYYY-MM-DD HH:mm'),
    date: startMoment.format('YYYY-MM-DD'),
    range,
    timezone: loc.timezone,
    locationName: loc.name,
    rulingPlanets: rp,
    rashis,
  };
}

module.exports = { computeRashiTransit, PARASHARI_GOOD_NOTES, PARASHARI_MODERATE_NOTES, PARASHARI_BAD_NOTES };
