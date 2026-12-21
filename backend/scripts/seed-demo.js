#!/usr/bin/env node
/**
 * backend/scripts/seed-demo.js
 *
 * Fills the database with one realistic demo shop, so the app, the dashboard and the website's
 * screenshots and demo videos show real-looking data: about 40 everyday products, 90 days of
 * deliveries and sales, staff with their own sign-ins and permissions, expiring batches, low and
 * out-of-stock products, a request to join, and the activity log behind all of it.
 *
 * It only ever adds this one shop. Other shops in the database are never touched.
 *
 *   cd backend
 *   node scripts/seed-demo.js --dry-run       build everything and print a summary, write nothing
 *   node scripts/seed-demo.js                 create the demo shop
 *   node scripts/seed-demo.js --replace       delete the demo shop (only that shop) and create it again
 *
 * Options:
 *   --name "Nelson Mart"     the shop's name (default "Nelson Mart")
 *   --owner "Otika Nelson"   the owner's name
 *   --days 90                how many days of history (14 to 180)
 *   --seed 7                 change this to get a different but repeatable shop
 *   --no-predictions         skip working out forecasts afterwards
 *
 * Sign-in PINs are printed at the end. They're demo PINs: don't use them for a real shop.
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const readline = require('readline');
const mongoose = require('mongoose');
const Store = require('../src/models/Store');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Sale = require('../src/models/Sale');
const Category = require('../src/models/Category');
const AlertSettings = require('../src/models/AlertSettings');
const ActivityLog = require('../src/models/ActivityLog');
const Prediction = require('../src/models/Prediction');
const Notification = require('../src/models/Notification');

// ---------------------------------------------------------------- options

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : fallback;
};

const SHOP = opt('name', 'Nelson Mart').trim();
const OWNER = opt('owner', 'Otika Nelson').trim();
const DAYS = Math.min(180, Math.max(14, parseInt(opt('days', '90'), 10) || 90));
const SEED = parseInt(opt('seed', '7'), 10) || 7;
const DRY = flag('dry-run');
const REPLACE = flag('replace');
const PREDICT = !flag('no-predictions');

const PINS = { owner: '2580', security: '1470', chiamaka: '1111', tunde: '2222', blessing: '3333', ifeanyi: '4444' };

// ---------------------------------------------------------------- random, but repeatable

let s = SEED >>> 0;
const rand = () => {
  // mulberry32
  s = (s + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const between = (a, b) => a + rand() * (b - a);
const int = (a, b) => Math.floor(between(a, b + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const weighted = (pairs) => {
  const total = pairs.reduce((t, [, w]) => t + w, 0);
  let r = rand() * total;
  for (const [v, w] of pairs) if ((r -= w) <= 0) return v;
  return pairs[pairs.length - 1][0];
};
const poisson = (mean) => {
  if (mean <= 0) return 0;
  if (mean > 30) return Math.max(0, Math.round(mean + Math.sqrt(mean) * (rand() + rand() + rand() - 1.5) * 2));
  const L = Math.exp(-mean);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand();
  } while (p > L);
  return k - 1;
};

const DAY = 86400000;
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const dayStart = (offset) => new Date(today.getTime() + offset * DAY);
const at = (offset, hour, minute = 0) => new Date(today.getTime() + offset * DAY + (hour * 60 + minute) * 60000);
const naira = (n) => `₦${Math.round(n).toLocaleString('en-NG')}`;
const id = () => new mongoose.Types.ObjectId();

// A barcode that looks like a Nigerian EAN-13 (615…) with a correct check digit.
const ean = (n) => {
  const body = `615${String(4000000 + n * 7919).padStart(9, '0').slice(-9)}`;
  const sum = [...body].reduce((t, d, i) => t + Number(d) * (i % 2 ? 3 : 1), 0);
  return body + ((10 - (sum % 10)) % 10);
};

// ---------------------------------------------------------------- what the shop sells
// price: selling price (₦). shelf: days from delivery to expiry. vel: units sold on an average day.
// pack: how many come in one delivery unit.

const CATALOG = [
  // Dairy
  { name: 'Peak Evaporated Milk 160g', category: 'Dairy', price: 450, shelf: 365, vel: 6, pack: 48 },
  { name: 'Peak Milk Powder 400g', category: 'Dairy', price: 3900, shelf: 540, vel: 1.4, pack: 12 },
  { name: 'Hollandia Yoghurt 1L', category: 'Dairy', price: 2200, shelf: 21, vel: 2.6, pack: 12, perishable: true },
  { name: 'Hollandia Evap Milk 190g', category: 'Dairy', price: 500, shelf: 300, vel: 3, pack: 48 },
  { name: 'Cowbell Milk 380g', category: 'Dairy', price: 2600, shelf: 540, vel: 1.1, pack: 12 },
  // Bakery
  { name: 'Agege Bread (sliced)', category: 'Bakery', price: 1200, shelf: 5, vel: 8, pack: 10, perishable: true },
  { name: 'Butterfield Bread', category: 'Bakery', price: 1500, shelf: 6, vel: 4, pack: 10, perishable: true },
  { name: 'Meat Pie', category: 'Bakery', price: 700, shelf: 3, vel: 5, pack: 10, perishable: true },
  // Drinks
  { name: 'Coca-Cola 50cl', category: 'Drinks', price: 300, shelf: 180, vel: 14, pack: 12 },
  { name: 'Fanta Orange 50cl', category: 'Drinks', price: 300, shelf: 180, vel: 9, pack: 12 },
  { name: 'Malta Guinness 33cl', category: 'Drinks', price: 500, shelf: 270, vel: 5, pack: 24 },
  { name: 'Milo 500g', category: 'Drinks', price: 3800, shelf: 540, vel: 1.6, pack: 12 },
  { name: 'Lipton Yellow Label (50 bags)', category: 'Drinks', price: 1600, shelf: 720, vel: 1, pack: 12 },
  { name: 'Chivita 100% Orange 1L', category: 'Drinks', price: 2400, shelf: 240, vel: 2, pack: 12 },
  { name: 'Eva Water 75cl', category: 'Drinks', price: 250, shelf: 365, vel: 12, pack: 12 },
  // Noodles and pasta
  { name: 'Indomie Chicken 70g', category: 'Noodles & Pasta', price: 250, shelf: 240, vel: 22, pack: 40 },
  { name: 'Golden Penny Spaghetti 500g', category: 'Noodles & Pasta', price: 1100, shelf: 540, vel: 5, pack: 20 },
  { name: 'Dangote Spaghetti 500g', category: 'Noodles & Pasta', price: 950, shelf: 540, vel: 3, pack: 20 },
  // Grains and flour
  { name: 'Mama Gold Rice 5kg', category: 'Grains & Flour', price: 9500, shelf: 365, vel: 0.9, pack: 5 },
  { name: 'Golden Penny Semovita 1kg', category: 'Grains & Flour', price: 1800, shelf: 300, vel: 3, pack: 10 },
  { name: 'Honeywell Wheat Meal 1kg', category: 'Grains & Flour', price: 2100, shelf: 300, vel: 1.6, pack: 10 },
  { name: 'Ijebu Garri 1kg', category: 'Grains & Flour', price: 1300, shelf: 120, vel: 3, pack: 10 },
  // Cooking
  { name: 'Kings Vegetable Oil 1L', category: 'Cooking', price: 3200, shelf: 365, vel: 2, pack: 12 },
  { name: 'Dangote Sugar 500g', category: 'Cooking', price: 900, shelf: 720, vel: 4, pack: 20 },
  { name: 'Knorr Chicken Cubes (50)', category: 'Cooking', price: 1500, shelf: 540, vel: 3, pack: 12 },
  { name: 'Gino Tomato Paste 70g', category: 'Cooking', price: 200, shelf: 365, vel: 10, pack: 50 },
  { name: 'Dangote Salt 500g', category: 'Cooking', price: 300, shelf: 1000, vel: 2, pack: 20 },
  // Canned
  { name: 'Titus Sardine 125g', category: 'Canned', price: 1100, shelf: 720, vel: 3, pack: 25 },
  { name: 'Geisha Mackerel 155g', category: 'Canned', price: 1400, shelf: 720, vel: 1.5, pack: 25 },
  // Snacks
  { name: 'Gala Sausage Roll', category: 'Snacks', price: 200, shelf: 21, vel: 14, pack: 24, perishable: true },
  { name: 'McVities Digestive 250g', category: 'Snacks', price: 900, shelf: 240, vel: 2, pack: 24 },
  { name: 'Plantain Chips 100g', category: 'Snacks', price: 500, shelf: 60, vel: 3, pack: 20, perishable: true },
  { name: 'Pringles Original 165g', category: 'Snacks', price: 2500, shelf: 365, vel: 0.6, pack: 12 },
  // Fresh
  { name: 'Eggs (crate of 30)', category: 'Fresh', price: 5500, shelf: 21, vel: 1.2, pack: 5, perishable: true },
  // Household and personal care
  { name: 'Dettol Soap 110g', category: 'Personal Care', price: 700, shelf: 1095, vel: 2, pack: 24 },
  { name: 'Close-Up Toothpaste 140g', category: 'Personal Care', price: 1200, shelf: 900, vel: 1.4, pack: 24 },
  { name: 'Always Ultra Pads', category: 'Personal Care', price: 1300, shelf: 1095, vel: 1.2, pack: 24 },
  { name: 'Hypo Bleach 1L', category: 'Household', price: 1100, shelf: 720, vel: 1, pack: 12 },
  // Baby
  { name: 'Pampers Size 3 (44)', category: 'Baby', price: 12000, shelf: 1095, vel: 0.3, pack: 4 },
  { name: 'Cerelac Wheat 400g', category: 'Baby', price: 4500, shelf: 365, vel: 0.6, pack: 12 },
];

// How busy each day of the week is (Sunday first).
const WEEKDAY = [0.7, 0.95, 0.9, 1.0, 1.0, 1.25, 1.5];
// Busier around lunch and after work.
const HOURS = [[8, 2], [9, 4], [10, 5], [11, 6], [12, 8], [13, 8], [14, 6], [15, 5], [16, 6], [17, 9], [18, 10], [19, 8], [20, 4]];

// ---------------------------------------------------------------- build the shop in memory
// Activity summaries use the same wording the backend writes for real actions
// (src/middleware/activityLog.js), so the demo looks exactly like real use.

function build() {
  const storeId = id();
  const ownerId = id();
  const start = -(DAYS - 1);

  const people = {
    owner: { _id: ownerId, name: OWNER, role: 'admin', loginPin: PINS.owner, securityPin: PINS.security, joined: start - 3 },
    chiamaka: {
      _id: id(), name: 'Chiamaka Obi', role: 'staff', loginPin: PINS.chiamaka, joined: start - 2,
      permissions: { viewProducts: true, processSales: true, scanProducts: true, addProducts: true, registerProducts: true },
      works: [1, 2, 3, 4, 5, 6], sells: 0.42,
    },
    tunde: {
      _id: id(), name: 'Tunde Bakare', role: 'staff', loginPin: PINS.tunde, joined: start + Math.round(DAYS * 0.25),
      permissions: { viewProducts: true, processSales: true, scanProducts: true, addProducts: true, registerProducts: false },
      works: [0, 2, 4, 5, 6], sells: 0.33,
    },
    blessing: {
      _id: id(), name: 'Blessing Eze', role: 'staff', loginPin: PINS.blessing, joined: Math.max(start + 1, -20),
      permissions: { viewProducts: true, processSales: true, scanProducts: false, addProducts: false, registerProducts: false },
      works: [1, 3, 5, 6], sells: 0.25, viaCode: true,
    },
  };
  const staff = [people.chiamaka, people.tunde, people.blessing];
  const logs = [];
  const log = (who, type, summary, details, when) =>
    logs.push({ _id: id(), storeId, userId: who._id, userName: who.name, role: who.role === 'admin' ? 'admin' : 'staff', type, summary, details: details || {}, createdAt: when });

  // Products, each starting with stock already on the shelf.
  let batchSeq = 1000;
  const batchNo = () => `B-${++batchSeq}`;
  const products = CATALOG.map((c, i) => ({
    _id: id(),
    storeId,
    name: c.name,
    barcode: c.category === 'Fresh' || c.category === 'Bakery' ? undefined : ean(i + 1),
    internalCode: c.category === 'Fresh' || c.category === 'Bakery' ? `RT-${String(i + 1).padStart(3, '0')}` : undefined,
    hasBarcode: !(c.category === 'Fresh' || c.category === 'Bakery'),
    category: c.category,
    isPerishable: !!c.perishable,
    genericPrice: c.price,
    thresholdValue: Math.max(5, Math.ceil(c.vel * 4)),
    batches: [],
    spec: c,
    createdAt: dayStart(start - 3),
  }));

  const deliver = (p, offset, hour, opts = {}) => {
    const c = p.spec;
    // Days of sales per delivery. Short-life goods come often in small lots; the rest less often.
    // Longer-life perishables are sometimes over-ordered, which is what leads to discounts.
    const cover = c.perishable ? (c.shelf >= 14 ? between(5, 14) : between(2, 4)) : between(12, 24);
    const qty = Math.max(c.pack, Math.ceil((c.vel * cover) / c.pack) * c.pack);
    const received = at(offset, hour, int(0, 50));
    const age = opts.aged ? between(0, 0.45) : between(0, 0.15); // stock isn't always fresh off the line
    const expiry = new Date(received.getTime() + Math.max(2, Math.round(c.shelf * (1 - age))) * DAY);
    const batch = { _id: id(), batchNumber: batchNo(), quantity: qty, expiryDate: expiry, receivedDate: received, price: p.genericPrice };
    p.batches.push(batch);
    p.lastRestocked = received;
    return batch;
  };

  products.forEach((p) => {
    deliver(p, start - 2, 10, { aged: true });
    if (!p.spec.perishable && rand() < 0.4) deliver(p, start - 1, 11, { aged: true });
  });
  log(people.owner, 'staff_added', `Added ${people.chiamaka.name}`, {}, at(start - 2, 9, 12));
  products.forEach((p, i) => log(people.owner, 'product_registered', `Registered ${p.name}`, { product: p.name }, at(start - 2, 9, 20 + i)));

  const sales = [];
  const priceChanges = [
    { name: 'Kings Vegetable Oil 1L', day: Math.round(start + DAYS * 0.45), to: 3400 },
    { name: 'Dangote Sugar 500g', day: Math.round(start + DAYS * 0.7), to: 950 },
  ];
  const stockFor = (p, date) => p.batches.filter((b) => b.quantity > 0 && (!b.expiryDate || b.expiryDate > date));
  const qtyOf = (p) => p.batches.reduce((t, b) => t + b.quantity, 0);

  for (let d = start; d <= 0; d++) {
    const date = dayStart(d);
    const wd = date.getDay();
    const isToday = d === 0;
    const hourLimit = isToday ? now.getHours() + now.getMinutes() / 60 : 24;
    const trend = 0.82 + 0.3 * ((d - start) / DAYS); // the shop is slowly getting busier
    const factor = WEEKDAY[wd] * trend * between(0.85, 1.15);

    // Who's in today.
    const working = staff.filter((p) => p.joined <= d && p.works.includes(wd));
    if (working.length === 0) working.push(people.chiamaka);
    working.forEach((p) => {
      const t = at(d, 7, int(35, 59));
      if (t < now) {
        log(p, 'sign_in', 'Signed in', {}, t);
        p.lastLogin = t;
      }
    });
    if (rand() < 0.55) {
      const t = at(d, int(9, 20), int(0, 59));
      if (t < now) {
        log(people.owner, 'sign_in', 'Signed in', {}, t);
        people.owner.lastLogin = t;
      }
    }
    // Staff joining partway through.
    if (d === people.tunde.joined) log(people.owner, 'staff_added', `Added ${people.tunde.name}`, {}, at(d - 1, 18, 5));
    if (d === people.blessing.joined) {
      log(people.owner, 'staff_approved', 'Let a new staff member in', { id: String(people.blessing._id) }, at(d - 1, 19, 22));
    }
    if (d === people.tunde.joined + 9) {
      log(people.owner, 'permissions_changed', 'Changed what a staff member can do', { staffId: String(people.tunde._id), permissions: people.tunde.permissions }, at(d, 9, 14));
    }

    // Now and then the owner fixes a product's details.
    if (rand() < 0.07) {
      const p = pick(products);
      log(people.owner, 'product_edited', 'Edited a product', { id: String(p._id) }, at(d, int(8, 20), int(0, 59)));
    }

    // Price changes.
    priceChanges.filter((c) => c.day === d).forEach((c) => {
      const p = products.find((x) => x.name === c.name);
      log(people.owner, 'price_changed', 'Changed a price', { productId: String(p._id), from: p.genericPrice, to: c.to }, at(d, 8, 20));
      p.genericPrice = c.to;
    });

    // Morning: deliveries for anything running low (perishables daily, the rest on Mon/Wed/Fri).
    const deliveryDay = [1, 3, 5].includes(wd);
    const receiver = pick(working.filter((p) => p.permissions?.addProducts).concat([people.owner]));
    products.forEach((p) => {
      if (isToday && now.getHours() < 9) return;
      const left = stockFor(p, date).reduce((t, b) => t + b.quantity, 0);
      const need = p.spec.perishable ? left < p.spec.vel * 1.5 : left < Math.max(p.spec.vel * 5, 14) && deliveryDay;
      if (need && rand() < 0.92) {
        const b = deliver(p, d, int(8, 9));
        log(receiver, 'stock_added', `Added ${b.quantity} of ${p.name}`, { productId: String(p._id), product: p.name, units: b.quantity }, b.receivedDate);
      }
    });

    // Expired batches: usually someone takes them off the shelf, not always straight away.
    products.forEach((p) => {
      p.batches
        .filter((b) => b.quantity > 0 && b.expiryDate && b.expiryDate <= date)
        .forEach((b) => {
          // Most are taken off the day they expire; the rest a day or two later.
          if (!isToday && rand() < (b.flagged ? 0.6 : 0.75)) {
            const t = at(d, 8, int(5, 50));
            log(receiver, 'batch_removed', 'Removed a batch', { id: String(p._id), batch: b.batchNumber, product: p.name, units: b.quantity, reason: 'expired' }, t);
            b.quantity = 0;
          } else b.flagged = true;
        });
    });

    // Discounts on perishables close to their date.
    products
      .filter((p) => p.spec.perishable && p.spec.shelf > 6)
      .forEach((p) => {
        const soon = stockFor(p, date).find((b) => b.expiryDate - date < 4 * DAY && b.quantity > p.spec.vel && !b.discounted);
        if (soon && rand() < 0.6) {
          soon.discounted = true;
          log(people.owner, 'discount', 'Applied a discount', { productId: String(p._id), batch: soon.batchNumber, percent: pick([20, 25, 30]) }, at(d, 10, int(0, 40)));
        }
      });

    // The day's sales, as customers' baskets.
    const lines = [];
    products.forEach((p) => {
      let units = poisson(p.spec.vel * factor);
      while (units > 0) {
        const take = Math.min(units, p.spec.vel > 8 ? int(1, 4) : 1);
        lines.push({ p, units: take });
        units -= take;
      }
    });
    // Shuffle, then group into baskets of 1-4 lines.
    for (let i = lines.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [lines[i], lines[j]] = [lines[j], lines[i]];
    }
    const sellers = working.filter((p) => p.permissions.processSales);
    while (lines.length) {
      const basket = lines.splice(0, weighted([[1, 5], [2, 4], [3, 2], [4, 1]]));
      const hour = weighted(HOURS);
      const when = at(d, hour, int(0, 59));
      if (when > now || hour > hourLimit) continue;
      const seller = rand() < 0.08 ? people.owner : weighted(sellers.map((p) => [p, p.sells]));
      const payment = weighted([['cash', 5], ['transfer', 4], ['card', 1]]);
      let amount = 0;
      let units = 0;
      const names = [];
      basket.forEach(({ p, units: want }) => {
        // First expired, first out: always from the batch that expires soonest.
        const batches = stockFor(p, when).sort((a, b) => a.expiryDate - b.expiryDate);
        let need = want;
        for (const b of batches) {
          if (need <= 0) break;
          const q = Math.min(need, b.quantity);
          if (q <= 0) continue;
          b.quantity -= q;
          need -= q;
          const price = b.discounted ? Math.round((p.genericPrice * 0.75) / 50) * 50 : p.genericPrice;
          sales.push({
            _id: id(), storeId, productId: p._id, productName: p.name, batchNumber: b.batchNumber, category: p.category,
            quantitySold: q, priceAtSale: price, totalAmount: q * price, saleDate: when, paymentMethod: payment,
            soldBy: { userId: seller._id, role: seller.role === 'admin' ? 'admin' : 'staff' }, createdAt: when, updatedAt: when,
          });
          amount += q * price;
          units += q;
          if (!names.includes(p.name)) names.push(p.name);
        }
      });
      if (units > 0) {
        log(seller, 'sale', `Sold ${names.length === 1 ? names[0] : `${units} items`} for ${naira(amount)}`, { amount, units, products: names }, when);
      }
    }
  }

  // ---- Make sure today's picture shows every state the app and dashboard can show.
  const byName = (n) => products.find((p) => p.name === n);
  const reshape = (name, fn) => {
    const p = byName(name);
    if (p) fn(p);
  };
  const soonBatch = (p, days, qty) => {
    const live = stockFor(p, now).sort((a, b) => a.expiryDate - b.expiryDate);
    const b = live[0] || deliver(p, -1, 9);
    b.expiryDate = new Date(today.getTime() + days * DAY + 20 * 3600000);
    if (qty) b.quantity = qty;
  };
  // Expiring soon.
  reshape('Hollandia Yoghurt 1L', (p) => soonBatch(p, 5, 14));
  reshape('Agege Bread (sliced)', (p) => soonBatch(p, 1, 9));
  reshape('Eggs (crate of 30)', (p) => soonBatch(p, 4, 6));
  reshape('Gala Sausage Roll', (p) => soonBatch(p, 12, 30));
  reshape('Plantain Chips 100g', (p) => soonBatch(p, 18, 16));
  // Past its date and still on the shelf.
  reshape('Meat Pie', (p) => {
    const b = p.batches[p.batches.length - 1] || deliver(p, -4, 9);
    b.expiryDate = new Date(today.getTime() - 1 * DAY + 18 * 3600000);
    b.quantity = 4;
  });
  // Out of stock.
  ['Pringles Original 165g', 'Malta Guinness 33cl'].forEach((n) =>
    reshape(n, (p) => p.batches.forEach((b) => (b.quantity = 0)))
  );
  // Running low (under 10).
  [['Mama Gold Rice 5kg', 4], ['Kings Vegetable Oil 1L', 6], ['Cerelac Wheat 400g', 3]].forEach(([n, q]) =>
    reshape(n, (p) => {
      const live = stockFor(p, now);
      p.batches.forEach((b) => (b.quantity = 0));
      (live[0] || deliver(p, -10, 9)).quantity = q;
    })
  );

  // Tidy up: drop empty batches, work out totals.
  products.forEach((p) => {
    p.batches = p.batches
      .filter((b) => b.quantity > 0)
      .map(({ flagged, discounted, ...b }) => b);
    p.totalQuantity = p.batches.reduce((t, b) => t + b.quantity, 0);
  });

  // Someone asking to join right now.
  const pending = {
    _id: id(), name: 'Ifeanyi Okafor', role: 'staff', loginPin: PINS.ifeanyi, approvalStatus: 'pending',
    createdAt: new Date(now.getTime() - 40 * 60000),
  };

  // Users.
  const userDocs = [people.owner, ...staff].map((p) => ({
    _id: p._id, name: p.name, role: p.role, loginPin: p.loginPin, securityPin: p.securityPin, storeId, storeName: SHOP,
    isActive: true, approvalStatus: 'approved', createdBy: p.role === 'staff' && !p.viaCode ? ownerId : null,
    lastLogin: p.lastLogin || null, permissions: p.permissions,
    createdAt: at(p.joined, 9, 0), updatedAt: p.lastLogin || at(p.joined, 9, 0),
  }));
  userDocs.push({ ...pending, storeId, storeName: SHOP, isActive: true, updatedAt: pending.createdAt });

  const categories = [...new Set(products.map((p) => p.category))].map((name) => ({
    _id: id(), storeId, name, productCount: products.filter((p) => p.category === name).length, createdBy: 'admin',
    createdAt: dayStart(start - 3), updatedAt: dayStart(start - 3),
  }));

  const productDocs = products.map(({ spec, ...p }) => ({ ...p, updatedAt: now }));

  return {
    storeId,
    store: { _id: storeId, name: SHOP, ownerId, isActive: true, createdAt: dayStart(start - 3), updatedAt: now },
    users: userDocs,
    products: productDocs,
    sales,
    categories,
    logs: logs.filter((l) => l.createdAt <= now),
    alertSettings: { storeId, userId: String(ownerId), thresholds: { critical: 7, highUrgency: 14, earlyWarning: 30 } },
  };
}

// ---------------------------------------------------------------- checks and output

/** Runs every document through its Mongoose model, so bad data fails here and not in the app. */
async function validate(Model, docs, label) {
  const out = [];
  for (const d of docs) {
    const doc = new Model(d);
    try {
      await doc.validate();
    } catch (err) {
      throw new Error(`${label}: ${err.message}\n${JSON.stringify(d).slice(0, 300)}`);
    }
    const obj = doc.toObject({ depopulate: true });
    // Keep the dates we chose; Mongoose would otherwise stamp them as "now".
    if (d.createdAt) obj.createdAt = d.createdAt;
    if (d.updatedAt) obj.updatedAt = d.updatedAt;
    out.push(obj);
  }
  return out;
}

function summarise(data) {
  const revenue = data.sales.reduce((t, x) => t + x.totalAmount, 0);
  const todaySales = data.sales.filter((x) => x.saleDate >= today);
  const p = data.products;
  const expSoon = p.filter((x) => x.batches.some((b) => b.expiryDate > now && b.expiryDate - now <= 30 * DAY)).length;
  const expired = p.filter((x) => x.batches.some((b) => b.expiryDate <= now)).length;
  console.log(`
  Shop          ${SHOP}
  History       ${DAYS} days
  Products      ${p.length} in ${data.categories.length} categories, ${p.reduce((t, x) => t + x.totalQuantity, 0).toLocaleString('en-NG')} units on the shelves
  Sales         ${data.sales.length.toLocaleString('en-NG')} lines, ${naira(revenue)} in total, ${naira(todaySales.reduce((t, x) => t + x.totalAmount, 0))} today
  Stock         ${expSoon} expiring within 30 days, ${expired} past expiry, ${p.filter((x) => x.totalQuantity > 0 && x.totalQuantity < 10).length} running low, ${p.filter((x) => x.totalQuantity === 0).length} out of stock
  Team          ${data.users.filter((u) => u.role === 'staff' && u.approvalStatus === 'approved').length} staff, 1 waiting to join
  Activity      ${data.logs.length.toLocaleString('en-NG')} entries`);
}

function printPins(shopCode) {
  console.log(`
  Sign in with shop code ${shopCode || '(shown in the app)'}:
    ${OWNER.padEnd(16)} owner   PIN ${PINS.owner}   security PIN ${PINS.security}
    ${'Chiamaka Obi'.padEnd(16)} staff   PIN ${PINS.chiamaka}   (can do everything)
    ${'Tunde Bakare'.padEnd(16)} staff   PIN ${PINS.tunde}   (can't register new products)
    ${'Blessing Eze'.padEnd(16)} staff   PIN ${PINS.blessing}   (can only sell)
    ${'Ifeanyi Okafor'.padEnd(16)} waiting to be let in
`);
}

const ask = (q) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(q, (a) => {
      rl.close();
      resolve(a.trim());
    });
  });

async function removeShop(store) {
  const sid = store._id;
  const results = await Promise.all([
    Product.deleteMany({ storeId: sid }),
    Sale.deleteMany({ storeId: sid }),
    Category.deleteMany({ storeId: sid }),
    ActivityLog.deleteMany({ storeId: sid }),
    AlertSettings.deleteMany({ storeId: sid }),
    Prediction.deleteMany({ storeId: sid }),
    Notification.deleteMany({ storeId: sid }),
    User.deleteMany({ storeId: sid }),
  ]);
  await User.deleteOne({ _id: store.ownerId });
  await Store.deleteOne({ _id: sid });
  const n = results.reduce((t, r) => t + (r.deletedCount || 0), 0);
  console.log(`  Removed the old "${store.name}" and ${n.toLocaleString('en-NG')} of its records.`);
}

// ---------------------------------------------------------------- main

async function main() {
  console.log(DRY ? '\nDry run: building the demo shop without saving anything.' : '\nBuilding the demo shop…');
  const data = build();

  const docs = {
    store: (await validate(Store, [data.store], 'Store'))[0],
    users: await validate(User, data.users, 'User'),
    products: await validate(Product, data.products, 'Product'),
    sales: await validate(Sale, data.sales, 'Sale'),
    categories: await validate(Category, data.categories, 'Category'),
    logs: await validate(ActivityLog, data.logs, 'ActivityLog'),
    alertSettings: (await validate(AlertSettings, [data.alertSettings], 'AlertSettings'))[0],
  };
  // Product's pre-save hook isn't run by a direct insert, so the totals were worked out above.
  summarise(data);

  if (DRY) {
    console.log('\n  Everything passed the models’ checks. Nothing was written.');
    printPins();
    return;
  }

  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGO_URI is not set in backend/.env');
  await mongoose.connect(uri);
  console.log(`\n  Database: ${mongoose.connection.db.databaseName} (on ${mongoose.connection.host})`);

  const existing = await Store.findOne({ name: { $regex: new RegExp(`^${SHOP.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } });
  if (existing) {
    if (!REPLACE) {
      console.log(`\n  A shop called "${existing.name}" already exists, so nothing was added.`);
      console.log('  Run again with --replace to delete that shop (only that shop) and make it again,');
      console.log('  or pick another name with --name "Another Name".');
      return;
    }
    console.log(`\n  --replace deletes the shop "${existing.name}" with all its products, sales, staff and activity.`);
    console.log('  No other shop is touched. This can’t be undone.');
    const typed = await ask(`  Type the shop name (${existing.name}) to go on, or press Enter to cancel: `);
    if (typed !== existing.name) {
      console.log('  Cancelled. Nothing changed.');
      return;
    }
    await removeShop(existing);
  }

  // Direct inserts keep the backdated createdAt/updatedAt; every document was validated above.
  await Store.collection.insertOne(docs.store);
  await User.collection.insertMany(docs.users);
  await Category.collection.insertMany(docs.categories);
  await Product.collection.insertMany(docs.products);
  for (let i = 0; i < docs.sales.length; i += 2000) await Sale.collection.insertMany(docs.sales.slice(i, i + 2000));
  for (let i = 0; i < docs.logs.length; i += 2000) await ActivityLog.collection.insertMany(docs.logs.slice(i, i + 2000));
  await AlertSettings.collection.insertOne({ ...docs.alertSettings, createdAt: now, updatedAt: now });

  const { assignNewCode } = require('../src/services/shopCode');
  const store = await Store.findById(data.storeId);
  const shopCode = await assignNewCode(store);
  console.log('\n  Saved.');

  if (PREDICT) {
    // Forecasts and expiry risk, the same way the backend works them out after a sale.
    try {
      const { savePredictionToDatabase } = require('../src/services/predicitveAnalytics');
      let done = 0;
      for (const p of docs.products) {
        if (await savePredictionToDatabase(p._id).catch(() => null)) done++;
        process.stdout.write(`\r  Forecasts: ${done} of ${docs.products.length}`);
      }
      console.log('');
    } catch (e) {
      console.log(`\n  Skipped forecasts (${e.message}). The backend works them out as sales come in.`);
    }
  }

  printPins(shopCode);
}

if (require.main === module) {
  main()
    .catch((e) => {
      console.error(`\n  ${e.message}`);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect().catch(() => {}));
} else {
  module.exports = { build };
}