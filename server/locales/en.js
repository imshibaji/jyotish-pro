// =====================================================================
//  server/locales/en.js — English (base language)
//  All server text is written in English; the other languages translate from it.
//  The English content tables live in ../constants.js and are re-exported here
//  so every language is reachable from one place: require('./locales').
// =====================================================================
const C = require('../constants');

module.exports = {
  code: 'en',
  name: 'English',
  content: {
    HOUSE_THEME: C.HOUSE_THEME,
    PLANET_NATURE: C.PLANET_NATURE,
    HOUSE_RESULTS: C.HOUSE_RESULTS,
    PLANET_REMEDY: C.PLANET_REMEDY,
    TOPIC_PRACTICAL: C.TOPIC_PRACTICAL,
    REMEDY_NOTE: C.REMEDY_NOTE,
    DISCLAIMER: C.DISCLAIMER,
    PREDICTION_DISCLAIMER: C.PREDICTION_DISCLAIMER,
    NO_TOPIC_HINT: C.NO_TOPIC_HINT,
    MARRIAGE_STATUS_HINT: C.MARRIAGE_STATUS_HINT,
    KP_TOPICS: C.KP_TOPICS,
    KP_NOTE: C.KP_NOTE,
  },
};
