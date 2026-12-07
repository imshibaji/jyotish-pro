// =====================================================================
//  server/adminConfig.js — Developer-Configured Default Admin Login
//  Change `defaultUsername` and `defaultPassword` here (or set
//  JYOTISH_ADMIN_USER / JYOTISH_ADMIN_PASS environment variables)
//  before building or deploying.
// =====================================================================
module.exports = {
  defaultUsername: process.env.JYOTISH_ADMIN_USER || 'admin',
  defaultPassword: process.env.JYOTISH_ADMIN_PASS || 'jyotish@admin',
};
