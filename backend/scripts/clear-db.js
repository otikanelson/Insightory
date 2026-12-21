/**
 * Empties every collection in the database the backend uses (MONGO_URI in backend/.env).
 *
 *   node scripts/clear-db.js            back up, then ask before deleting everything
 *   node scripts/clear-db.js --dry-run  only show what's there; changes nothing
 *   node scripts/clear-db.js --keep=users,stores   empty everything except these collections
 *
 * Before deleting, every collection is saved to backend/backups/<database>-<time>/ as JSON,
 * and you have to type the database's name to go ahead. Collections are emptied, not dropped,
 * so their indexes (e.g. one barcode per shop) stay in place.
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const keepArg = args.find((a) => a.startsWith('--keep='));
const keep = new Set(keepArg ? keepArg.slice('--keep='.length).split(',').map((s) => s.trim()).filter(Boolean) : []);

const ask = (question) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is not set in backend/.env');

  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  const dbName = db.databaseName;
  const host = mongoose.connection.host;

  const collections = (await db.listCollections({}, { nameOnly: true }).toArray())
    .map((c) => c.name)
    .filter((name) => !name.startsWith('system.'))
    .sort();

  console.log(`\nDatabase: ${dbName}  (on ${host})\n`);
  const counts = {};
  for (const name of collections) {
    counts[name] = await db.collection(name).countDocuments();
    const note = keep.has(name) ? '  (kept)' : '';
    console.log(`  ${name.padEnd(24)} ${String(counts[name]).padStart(7)} documents${note}`);
  }
  for (const k of keep) if (!collections.includes(k)) console.log(`\n  Note: --keep names "${k}", which doesn't exist here.`);

  const toClear = collections.filter((c) => !keep.has(c) && counts[c] > 0);
  if (toClear.length === 0) {
    console.log('\nNothing to delete.');
    return;
  }
  if (dryRun) {
    console.log(`\nDry run: would empty ${toClear.length} collections. Nothing was changed.`);
    return;
  }

  // 1. Back up everything that's about to be deleted.
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const backupDir = path.join(__dirname, '..', 'backups', `${dbName}-${stamp}`);
  fs.mkdirSync(backupDir, { recursive: true });
  const { EJSON } = mongoose.mongo.BSON;
  for (const name of toClear) {
    const docs = await db.collection(name).find({}).toArray();
    fs.writeFileSync(path.join(backupDir, `${name}.json`), EJSON.stringify(docs, null, 2, { relaxed: false }));
  }
  console.log(`\nBacked up ${toClear.length} collections to:\n  ${backupDir}`);

  // 2. Make sure this is the right database.
  console.log(`\nThis deletes every document in ${toClear.length} collections of "${dbName}". It can't be undone`);
  console.log('(except by restoring the backup above).');
  const typed = await ask(`Type the database name (${dbName}) to delete, or press Enter to cancel: `);
  if (typed !== dbName) {
    console.log('Cancelled. Nothing was deleted.');
    return;
  }

  // 3. Empty the collections.
  for (const name of toClear) {
    const { deletedCount } = await db.collection(name).deleteMany({});
    console.log(`  emptied ${name.padEnd(24)} ${deletedCount} deleted`);
  }
  console.log('\nDone. The backend will start fresh; onboard a new shop from the app.');
}

main()
  .catch((err) => {
    console.error('\nError:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());