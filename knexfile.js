// =====================================================================
//  knexfile.js — Knex.js Migration & Seeding Configuration
//  Default: SQLite via sql.js (zero native build dependencies).
//  Developers can change server/db/config.js or set JYOTISH_DB_DIALECT.
// =====================================================================
const path = require('path');
const dbConfig = require('./server/db/config');
const Client_SqlJs = require('./server/db/sqlJsKnexClient');

function buildKnexConfig() {
  const migrations = {
    directory: path.resolve(__dirname, 'server', 'db', 'migrations'),
    tableName: 'knex_migrations',
  };
  const seeds = {
    directory: path.resolve(__dirname, 'server', 'db', 'seeders'),
  };

  if (dbConfig.dialect === 'pg' && dbConfig.connectionString) {
    return {
      client: 'pg',
      connection: dbConfig.connectionString,
      migrations,
      seeds,
    };
  }
  if ((dbConfig.dialect === 'mysql' || dbConfig.dialect === 'mysql2') && dbConfig.connectionString) {
    return {
      client: 'mysql2',
      connection: dbConfig.connectionString,
      migrations,
      seeds,
    };
  }
  if (dbConfig.dialect === 'better-sqlite3') {
    return {
      client: 'better-sqlite3',
      connection: { filename: dbConfig.sqlite.dbPath },
      useNullAsDefault: true,
      migrations,
      seeds,
    };
  }

  // Default: SQLite powered by sql.js
  return {
    client: Client_SqlJs,
    connection: { filename: dbConfig.sqlite.dbPath },
    useNullAsDefault: true,
    pool: { min: 1, max: 1 },
    migrations,
    seeds,
  };
}

const config = buildKnexConfig();

module.exports = {
  development: config,
  production: config,
  buildKnexConfig,
};
