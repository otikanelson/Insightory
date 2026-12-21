// backend/src/models/ActivityLog.js
// One line per thing someone did in a shop: signing in, selling, adding stock, and so on.
// The owner reads these on the web dashboard to see what their staff are doing.

const mongoose = require('mongoose');

const TYPES = [
  'sign_in',
  'sale',
  'stock_added',
  'product_registered',
  'product_edited',
  'product_deleted',
  'batch_removed',
  'discount',
  'price_changed',
  'staff_added',
  'staff_approved',
  'staff_removed',
  'permissions_changed',
];

const ActivityLogSchema = new mongoose.Schema(
  {
    storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userName: { type: String, default: '' },
    role: { type: String, enum: ['admin', 'staff'], default: 'staff' },
    type: { type: String, enum: TYPES, required: true },
    // A short sentence for the feed, e.g. "Sold 3 items for ₦4,200".
    summary: { type: String, default: '' },
    // Numbers the dashboard can add up (amount, units, product ids...).
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ActivityLogSchema.index({ storeId: 1, createdAt: -1 });
ActivityLogSchema.index({ storeId: 1, userId: 1, createdAt: -1 });
// Keep six months of history; older entries are removed by MongoDB automatically.
ActivityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 183 });

ActivityLogSchema.statics.TYPES = TYPES;

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);
