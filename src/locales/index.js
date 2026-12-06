// =====================================================================
//  renderer/locales/index.js — language registry for the interface
//  Priority: en (base) -> bn (secondary) -> hi (third).
//  Each language file registers itself on window.LOCALES:
//    ui             text for elements marked data-i18n and the tab names
//    fromBnSource   the interface source text is written in Bengali; this
//                   table converts it to the language (not needed for bn)
//  English text coming from the server is translated with the tables the
//  server publishes at /api/i18n.js (server/locales).
// =====================================================================
window.LOCALES = window.LOCALES || {};
window.LOCALE_ORDER = ['en', 'bn', 'hi'];
