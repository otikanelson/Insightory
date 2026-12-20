/**
 * Shop codes: how people find their shop and sign in as themselves.
 *
 * - Every shop has a 6-character code (shown to the owner as a QR code).
 * - Anyone with the code can see the shop's team and pick themselves to sign in.
 * - New people can ask to join with the code; the owner approves or declines them.
 */
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Store = require('../models/Store');
const { normaliseCode, isValidCode, assignNewCode, ensureShopCode } = require('../services/shopCode');

const MAX_PENDING_PER_SHOP = 20;

function sessionFor(user) {
  return jwt.sign(
    { userId: user._id.toString(), role: user.role, storeId: user.storeId ? user.storeId.toString() : null },
    process.env.JWT_SECRET || 'your-secret-key',
    { expiresIn: '7d' }
  );
}

async function findStoreByCode(raw) {
  const code = normaliseCode(raw);
  if (!isValidCode(code)) return null;
  return Store.findOne({ joinCode: code, isActive: true });
}

/** GET /api/auth/shops/:code  (public) - the shop's name and who works there. */
exports.getShopByCode = async (req, res) => {
  try {
    const store = await findStoreByCode(req.params.code);
    if (!store) {
      return res.status(404).json({ success: false, error: 'No shop has that code', code: 'SHOP_NOT_FOUND' });
    }

    const people = await User.find({
      storeId: store._id,
      role: { $in: ['admin', 'staff'] },
      $or: [{ isActive: true }, { approvalStatus: 'pending' }],
    })
      .select('name role approvalStatus')
      .lean();

    const team = people
      .map((p) => ({ id: p._id.toString(), name: p.name, role: p.role, pending: p.approvalStatus === 'pending' }))
      .sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === 'admin' ? -1 : 1));

    res.json({ success: true, data: { storeName: store.name, shopCode: store.joinCode, team } });
  } catch (error) {
    console.error('getShopByCode error:', error);
    res.status(500).json({ success: false, error: 'Could not look up that shop' });
  }
};

/** POST /api/auth/shops/:code/join  (public) - ask to join. The owner has to approve. */
exports.requestToJoin = async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const pin = String(req.body?.pin || '');

    if (name.length < 2 || name.length > 40) {
      return res.status(400).json({ success: false, error: 'Name must be 2 to 40 characters', code: 'INVALID_NAME' });
    }
    if (!/^\d{4}$/.test(pin)) {
      return res.status(400).json({ success: false, error: 'PIN must be exactly 4 digits', code: 'INVALID_PIN' });
    }

    const store = await findStoreByCode(req.params.code);
    if (!store) {
      return res.status(404).json({ success: false, error: 'No shop has that code', code: 'SHOP_NOT_FOUND' });
    }

    const pendingCount = await User.countDocuments({ storeId: store._id, approvalStatus: 'pending' });
    if (pendingCount >= MAX_PENDING_PER_SHOP) {
      return res.status(429).json({ success: false, error: 'Too many people are waiting to join this shop', code: 'TOO_MANY_PENDING' });
    }

    const pinTaken = await User.exists({ storeId: store._id, role: 'staff', loginPin: pin });
    if (pinTaken) {
      return res.status(400).json({ success: false, error: 'Someone at this shop already uses that PIN', code: 'PIN_IN_USE' });
    }

    const user = await User.create({
      name,
      loginPin: pin,
      role: 'staff',
      storeId: store._id,
      storeName: store.name,
      createdBy: store.ownerId,
      isActive: false,
      approvalStatus: 'pending',
    });

    res.status(201).json({
      success: true,
      data: { id: user._id.toString(), name: user.name, storeName: store.name, status: 'pending' },
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ success: false, error: 'Someone at this shop already uses that PIN', code: 'PIN_IN_USE' });
    }
    console.error('requestToJoin error:', error);
    res.status(500).json({ success: false, error: 'Could not send your request' });
  }
};

/**
 * POST /api/auth/login with { userId, pin }  (public)
 * Signs in one specific person: their PIN is only checked against their own account.
 */
exports.loginAsPerson = async (req, res) => {
  try {
    const { userId, pin } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(userId) || !/^\d{4}$/.test(String(pin || ''))) {
      return res.status(400).json({ success: false, error: 'Choose your name and enter your 4-digit PIN' });
    }

    const user = await User.findById(userId);
    if (!user || !['admin', 'staff'].includes(user.role)) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    if (user.loginPin !== String(pin)) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
    if (user.approvalStatus === 'pending') {
      return res.status(403).json({ success: false, error: 'Waiting for the owner to approve you', code: 'PENDING_APPROVAL' });
    }
    if (!user.isActive) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    user.lastLogin = new Date();
    await user.save();

    const data = {
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        storeId: user.storeId,
        storeName: user.storeName,
        shopCode: await ensureShopCode(user.storeId),
        permissions: user.permissions || {},
      },
      sessionToken: sessionFor(user),
    };
    if (user.role === 'admin' && user.securityPin) data.user.securityPin = user.securityPin;

    res.json({ success: true, data });
  } catch (error) {
    console.error('loginAsPerson error:', error);
    res.status(500).json({ success: false, error: 'Login failed' });
  }
};

// ---- Owner only (behind authenticate + tenantFilter) ----

function requireAdmin(req, res) {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ success: false, error: 'Only the shop owner can do this' });
    return false;
  }
  return true;
}

/** GET /api/auth/shop/code - the owner's shop code. */
exports.getMyShopCode = async (req, res) => {
  try {
    if (!requireAdmin(req, res)) return;
    const shopCode = await ensureShopCode(req.user.storeId);
    if (!shopCode) return res.status(404).json({ success: false, error: 'Shop not found' });
    res.json({ success: true, data: { shopCode, storeName: req.user.storeName } });
  } catch (error) {
    console.error('getMyShopCode error:', error);
    res.status(500).json({ success: false, error: 'Could not get your shop code' });
  }
};

/** POST /api/auth/shop/code/reset - replace the code (the old one stops working). */
exports.resetMyShopCode = async (req, res) => {
  try {
    if (!requireAdmin(req, res)) return;
    const store = await Store.findById(req.user.storeId);
    if (!store) return res.status(404).json({ success: false, error: 'Shop not found' });
    const shopCode = await assignNewCode(store);
    res.json({ success: true, data: { shopCode } });
  } catch (error) {
    console.error('resetMyShopCode error:', error);
    res.status(500).json({ success: false, error: 'Could not reset your shop code' });
  }
};

/** GET /api/auth/shop/pending - people waiting to join. */
exports.getPending = async (req, res) => {
  try {
    if (!requireAdmin(req, res)) return;
    const people = await User.find({ storeId: req.user.storeId, approvalStatus: 'pending' })
      .select('name createdAt')
      .sort({ createdAt: 1 })
      .lean();
    res.json({
      success: true,
      data: people.map((p) => ({ id: p._id.toString(), name: p.name, requestedAt: p.createdAt })),
    });
  } catch (error) {
    console.error('getPending error:', error);
    res.status(500).json({ success: false, error: 'Could not load requests' });
  }
};

async function findPending(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(404).json({ success: false, error: 'Request not found' });
    return null;
  }
  const user = await User.findOne({ _id: req.params.id, storeId: req.user.storeId, approvalStatus: 'pending' });
  if (!user) res.status(404).json({ success: false, error: 'Request not found' });
  return user;
}

/** POST /api/auth/shop/pending/:id/approve */
exports.approve = async (req, res) => {
  try {
    if (!requireAdmin(req, res)) return;
    const user = await findPending(req, res);
    if (!user) return;
    user.approvalStatus = 'approved';
    user.isActive = true;
    await user.save();
    res.json({ success: true, data: { id: user._id.toString(), name: user.name } });
  } catch (error) {
    console.error('approve error:', error);
    res.status(500).json({ success: false, error: 'Could not approve' });
  }
};

/** DELETE /api/auth/shop/pending/:id - decline (removes the request). */
exports.decline = async (req, res) => {
  try {
    if (!requireAdmin(req, res)) return;
    const user = await findPending(req, res);
    if (!user) return;
    await user.deleteOne();
    res.json({ success: true, data: { id: req.params.id } });
  } catch (error) {
    console.error('decline error:', error);
    res.status(500).json({ success: false, error: 'Could not decline' });
  }
};