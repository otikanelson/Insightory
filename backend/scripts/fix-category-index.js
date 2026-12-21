// backend/scripts/fix-category-index.js
//
// One-off. Categories used to be shared by every shop, with a database rule that a category
// name could exist only once in the whole database (index "name_1"). Categories now belong to
// one shop, so that old rule has to go, or a second shop can't create its own "Dairy".
// This deletes no data: it only removes that one index.
//
//   cd backend
//   node scripts/fix-category-index.js

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');

(async () => {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error('No MONGO_URI in backend/.env');
    process.exit(1);
  }
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  const exists = (await db.listCollections({ name: 'categories' }).toArray()).length > 0;
  if (!exists) {
    console.log('No categories collection yet. Nothing to fix.');
  } else {
    const indexes = await db.collection('categories').indexes();
    if (indexes.some((i) => i.name === 'name_1')) {
      await db.collection('categories').dropIndex('name_1');
      console.log('Removed the old shared-category rule (categories.name_1).');
    } else {
      console.log('The old shared-category rule is already gone. Nothing to fix.');
    }
  }
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
