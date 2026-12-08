// =====================================================================
//  server/db/config.js — Central Knex.js Database Configuration
//  Default dialect is 'sqlite' (powered by sql.js via SqlJsKnexClient
//  for zero-native-build cross-platform compatibility).
//  Developers can change `dialect` or set JYOTISH_DB_DIALECT / DATABASE_URL
//  to switch to PostgreSQL ('pg'), MySQL ('mysql2'), or native SQLite.
// =====================================================================
const path = require('path');

const DATA_DIR =
  process.env.JYOTISH_DATA_DIR || path.resolve(__dirname, '..', '..', 'data');

module.exports = {
  // Default: 'sqlite' (sql.js) | Future options: 'pg' | 'mysql2' | 'better-sqlite3'
  dialect: process.env.JYOTISH_DB_DIALECT || 'sqlite',

  sqlite: {
    dataDir: DATA_DIR,
    dbPath: path.join(DATA_DIR, 'tutorials.sqlite'),
  },

  // Optional external database connection string (used when dialect !== 'sqlite')
  connectionString: process.env.DATABASE_URL || '',
};
