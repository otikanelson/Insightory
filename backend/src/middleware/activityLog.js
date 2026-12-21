// backend/src/middleware/activityLog.js
// Records an ActivityLog entry after a request succeeds, without touching the controllers.
//
//   router.post('/process-sale', track('sale', summarizeSale), processSale)
//
// `summarize(req, body)` returns { summary, details } (it may be async). The entry is written after
// the response has gone out, and a failure to log never affects the request itself.

const ActivityLog = require('../models/ActivityLog');

const naira = (n) => `₦${Math.round(Number(n) || 0).toLocaleString('en-NG')}`;

function track(type, summarize) {
  return (req, res, next) => {
    // Keep a copy of what the controller sends back, so the summary can use it.
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      res.locals.activityBody = body;
      return originalJson(body);
    };

    res.on('finish', async () => {
      try {
        const body = res.locals.activityBody;
        if (res.statusCode >= 400 || !body || body.success === false) return;

        // Who did it: the signed-in user, or (for sign-in) the user in the response.
        const actor = req.user && req.user.storeId
          ? { id: req.user.id, name: req.user.name, role: req.user.role, storeId: req.user.storeId }
          : body.data && body.data.user
            ? { id: body.data.user.id, name: body.data.user.name, role: body.data.user.role, storeId: body.data.user.storeId }
            : null;
        if (!actor || !actor.storeId) return;

        const { summary = '', details = {} } = (summarize ? await summarize(req, body) : null) || {};
        await ActivityLog.create({
          storeId: actor.storeId,
          userId: actor.id,
          userName: actor.name || '',
          role: actor.role === 'admin' ? 'admin' : 'staff',
          type,
          summary,
          details,
        });
      } catch (err) {
        console.error(`Activity log (${type}) failed:`, err.message);
      }
    });

    next();
  };
}

// ---- summaries for the routes we track ----

const Product = require('../models/Product');

async function summarizeSale(req) {
  const items = Array.isArray(req.body && req.body.items) ? req.body.items : [];
  const units = items.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
  const amount = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.price) || 0), 0);
  let names = [];
  try {
    const ids = items.map((i) => i.productId).filter(Boolean);
    const products = await Product.find({ _id: { $in: ids } }).select('name').lean();
    names = products.map((p) => p.name);
  } catch (e) {
    /* names are optional */
  }
  const what = names.length === 1 ? names[0] : `${units} ${units === 1 ? 'item' : 'items'}`;
  return {
    summary: `Sold ${what} for ${naira(amount)}`,
    details: { amount, units, products: names, productIds: items.map((i) => i.productId) },
  };
}

function summarizeStockAdded(req, body) {
  const p = (body && body.data) || {};
  const qty = Number(req.body && (req.body.quantity ?? (req.body.batch && req.body.batch.quantity))) || 0;
  return {
    summary: qty ? `Added ${qty} of ${p.name || req.body.name || 'a product'}` : `Added stock of ${p.name || req.body.name || 'a product'}`,
    details: { productId: p._id, product: p.name || req.body.name, units: qty },
  };
}

function summarizeRegistered(req) {
  return { summary: `Registered ${req.body && req.body.name ? req.body.name : 'a new product'}`, details: { product: req.body && req.body.name } };
}

const simple = (text) => (req) => ({ summary: text, details: { id: req.params.id, batch: req.params.batchNumber } });

module.exports = {
  track,
  summarizeSale,
  summarizeStockAdded,
  summarizeRegistered,
  simple,
};
