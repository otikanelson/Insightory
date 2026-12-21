// backend/src/controllers/activityController.js
// The shop's activity feed, for the owner.

const mongoose = require('mongoose');
const ActivityLog = require('../models/ActivityLog');

/**
 * @route  GET /api/activity?userId=&type=&limit=&before=
 * `type` takes one type or a comma-separated list.
 * Newest first. `before` is an ISO date for loading older entries.
 */
exports.getActivity = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only the shop owner can see activity' });
    }
    const { userId, type, before } = req.query;
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);

    const query = { storeId: req.user.storeId };
    if (userId && mongoose.isValidObjectId(userId)) query.userId = userId;
    // One type, or several separated by commas (e.g. ?type=stock_added,product_edited).
    const types = String(type || '').split(',').filter((t) => ActivityLog.TYPES.includes(t));
    if (types.length === 1) query.type = types[0];
    else if (types.length > 1) query.type = { $in: types };
    if (before && !isNaN(Date.parse(before))) query.createdAt = { $lt: new Date(before) };

    const items = await ActivityLog.find(query).sort({ createdAt: -1 }).limit(limit).lean();
    res.json({ success: true, data: items, hasMore: items.length === limit });
  } catch (error) {
    console.error('Get activity error:', error);
    res.status(500).json({ success: false, error: 'Could not load activity' });
  }
};
