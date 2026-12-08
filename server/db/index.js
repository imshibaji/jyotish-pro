// =====================================================================
//  server/db/index.js — Central Knex.js Instance, Migrations & Seeding
//  Uses an explicit StaticMigrationSource / StaticSeedSource so Knex
//  works identically in Node, Docker, and Electron app.asar bundles.
// =====================================================================
const knexFactory = require('knex');
const { buildKnexConfig } = require('../../knexfile');
const dbConfig = require('./config');
const initialMigration = require('./migrations/001_initial_schema');
const initialSeed = require('./seeders/001_initial_seed');

const STATIC_MIGRATIONS = {
  '001_initial_schema.js': initialMigration,
};

const migrationSource = {
  getMigrations() {
    return Promise.resolve(Object.keys(STATIC_MIGRATIONS));
  },
  getMigrationName(migration) {
    return migration;
  },
  getMigration(migration) {
    return Promise.resolve(STATIC_MIGRATIONS[migration]);
  },
};

const seedSource = {
  getSeeds() {
    return Promise.resolve(['001_initial_seed.js']);
  },
  getSeed(seedName) {
    if (seedName === '001_initial_seed.js') return Promise.resolve(initialSeed);
    return Promise.reject(new Error(`Unknown seed: ${seedName}`));
  },
};

let knexInstance = null;
let initPromise = null;

function getKnex() {
  if (!knexInstance) {
    knexInstance = knexFactory(buildKnexConfig());
  }
  return knexInstance;
}

async function ensureDb() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const db = getKnex();
    await db.migrate.latest({ migrationSource });
    await db.seed.run({ seedSource });
    return db;
  })();
  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

module.exports = {
  getKnex,
  ensureDb,
  dbConfig,
  migrationSource,
  seedSource,
};
