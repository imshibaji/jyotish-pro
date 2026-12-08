// =====================================================================
//  server/db/cli.js — Knex.js Migration & Seeding CLI Runner
//  Usage:
//    node server/db/cli.js migrate
//    node server/db/cli.js seed
//    node server/db/cli.js status
// =====================================================================
const { getKnex, migrationSource, seedSource } = require('./index');

async function main() {
  const cmd = process.argv[2] || 'migrate';
  const db = getKnex();
  try {
    if (cmd === 'migrate') {
      const [batchNo, log] = await db.migrate.latest({ migrationSource });
      console.log(`Knex migrate batch ${batchNo}:`, log.length ? log : 'Already up to date');
    } else if (cmd === 'rollback') {
      const [batchNo, log] = await db.migrate.rollback({ migrationSource });
      console.log(`Knex rollback batch ${batchNo}:`, log);
    } else if (cmd === 'seed') {
      const [log] = await db.seed.run({ seedSource });
      console.log('Knex seed complete:', log);
    } else if (cmd === 'status') {
      const [completed, pending] = await db.migrate.list({ migrationSource });
      console.log('Completed migrations:', completed.map((x) => x.name || x));
      console.log('Pending migrations:', pending.map((x) => x.file || x));
    } else {
      console.error(`Unknown command: ${cmd}. Use migrate | rollback | seed | status`);
      process.exitCode = 1;
    }
  } finally {
    await db.destroy();
  }
}

main().catch((err) => {
  console.error('Knex CLI error:', err);
  process.exit(1);
});
