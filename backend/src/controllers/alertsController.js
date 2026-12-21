// backend/src/controllers/alertsController.js
// Multi-threshold alert system controller

const mongoose = require('mongoose');
const Product = require('../models/Product');
const AlertSettings = require('../models/AlertSettings');
const Category = require('../models/Category');

/**
 * Helper: Get effective thresholds for a product (category > product > global fallback)
 */
const getEffectiveThresholds = async (product, globalThresholds) => {
  // Priority 1: Product-specific thresholds
  if (product.customAlertThresholds?.enabled) {
    return {
      critical: product.customAlertThresholds.critical || globalThresholds.critical,
      highUrgency: product.customAlertThresholds.highUrgency || globalThresholds.highUrgency,
      earlyWarning: product.customAlertThresholds.earlyWarning || globalThresholds.earlyWarning,
      isCustom: true,
      source: 'product'
    };
  }
  
  // Priority 2: Category-specific thresholds
  if (product.category) {
    const category = await Category.findOne({ name: product.category, storeId: product.storeId });
    if (category && category.customAlertThresholds?.enabled) {
      return {
        critical: category.customAlertThresholds.critical || globalThresholds.critical,
        highUrgency: category.customAlertThresholds.highUrgency || globalThresholds.highUrgency,
        earlyWarning: category.customAlertThresholds.earlyWarning || globalThresholds.earlyWarning,
        isCustom: true,
        source: 'category'
      };
    }
  }
  
  // Priority 3: Global thresholds
  return { ...globalThresholds, isCustom: false, source: 'global' };
};

/**
 * Helper: Determine alert level based on days until expiry
 */
const getAlertLevel = (daysLeft, thresholds) => {
  if (daysLeft < 0) {
    return { level: 'expired', color: '#8B0000', priority: 4 };
  } else if (daysLeft <= thresholds.critical) {
    return { level: 'critical', color: '#FF4444', priority: 3 };
  } else if (daysLeft <= thresholds.highUrgency) {
    return { level: 'high', color: '#FF9500', priority: 2 };
  } else if (daysLeft <= thresholds.earlyWarning) {
    return { level: 'early', color: '#FFCC00', priority: 1 };
  }
  return { level: 'normal', color: '#34C759', priority: 0 };
};

/**
 * Helper: Generate recommended actions based on alert level
 */
const getRecommendedActions = (alertLevel, daysLeft, quantity) => {
  const actions = [];
  
  switch (alertLevel) {
    case 'expired':
      actions.push({
        type: 'remove',
        label: 'Remove Immediately',
        icon: 'trash',
        description: 'Product has expired',
        urgent: true
      });
      break;
      
    case 'critical':
      actions.push({
        type: 'markdown',
        label: 'Discount 30-50%',
        icon: 'pricetag',
        description: `Only ${daysLeft} days left`,
        urgent: true
      });
      if (quantity > 5) {
        actions.push({
          type: 'transfer',
          label: 'Transfer Stock',
          icon: 'swap-horizontal',
          description: 'Move to faster location',
          urgent: false
        });
      }
      break;
      
    case 'high':
      actions.push({
        type: 'markdown',
        label: 'Discount 15-25%',
        icon: 'pricetag',
        description: 'Boost sales velocity',
        urgent: false
      });
      actions.push({
        type: 'promote',
        label: 'Feature Item',
        icon: 'megaphone',
        description: 'Add to promotions',
        urgent: false
      });
      break;
      
    case 'early':
      actions.push({
        type: 'monitor',
        label: 'Monitor Sales',
        icon: 'eye',
        description: 'Track daily movement',
        urgent: false
      });
      actions.push({
        type: 'adjust',
        label: 'Adjust Reorder',
        icon: 'refresh',
        description: 'Reduce next order',
        urgent: false
      });
      break;
  }
  
  return actions;
};

/**
 * @desc    Get all alerts with multi-threshold categorization
 * @route   GET /api/alerts
 * @query   ?level=critical&category=dairy&sortBy=urgency
 */
exports.getAlerts = async (req, res) => {
  try {
    const { level, category, sortBy = 'urgency' } = req.query;

    const storeId = req.user.storeId;
    if (!storeId) {
      return res.status(400).json({ success: false, error: 'Store ID is required' });
    }

    // This shop's alert timing (made with the defaults the first time).
    let settings = await AlertSettings.findOne({ storeId });
    if (!settings) {
      settings = await AlertSettings.create({
        storeId,
        userId: 'admin',
        thresholds: { critical: 7, highUrgency: 14, earlyWarning: 30 },
      });
    }
    // Plain numbers, so they can be copied and compared safely (with the defaults as a fallback).
    const t = settings.thresholds || {};
    const thresholds = {
      critical: Number(t.critical) || 7,
      highUrgency: Number(t.highUrgency) || 14,
      earlyWarning: Number(t.earlyWarning) || 30,
    };
    const now = new Date();
    const DAY = 1000 * 60 * 60 * 24;

    // Every product with stock in this shop. Expiry alerts used to look only at products marked
    // "perishable", so a batch of anything else could expire without an alert; and batches that had
    // sold out (quantity 0) still raised alerts. Now: any batch that still has stock and has a date.
    const products = await Product.find({ ...req.tenantFilter, totalQuantity: { $gt: 0 } }).lean();

    // Categories with their own alert timing, fetched once (asking the database once per product
    // made this request slow enough for the app to give up waiting).
    const customCategories = await Category.find({
      storeId,
      'customAlertThresholds.enabled': true,
    }).lean();
    const categoryTiming = new Map(customCategories.map((c) => [c.name, c.customAlertThresholds]));
    const timingFor = (product) => {
      const own = product.customAlertThresholds?.enabled ? product.customAlertThresholds : null;
      const custom = own || categoryTiming.get(product.category);
      if (!custom) return { ...thresholds, isCustom: false };
      return {
        critical: custom.critical || thresholds.critical,
        highUrgency: custom.highUrgency || thresholds.highUrgency,
        earlyWarning: custom.earlyWarning || thresholds.earlyWarning,
        isCustom: true,
      };
    };

    const alerts = [];
    const withExpiryAlert = new Set();

    for (const product of products) {
      const datedBatches = (product.batches || []).filter((b) => b.expiryDate && Number(b.quantity) > 0);
      if (datedBatches.length === 0) continue;

      const effectiveThresholds = timingFor(product);

      for (const batch of datedBatches) {
        const daysLeft = Math.ceil((new Date(batch.expiryDate) - now) / DAY);
        if (daysLeft > effectiveThresholds.earlyWarning) continue;

        const alertInfo = getAlertLevel(daysLeft, effectiveThresholds);
        alerts.push({
          alertId: `${product._id}_${batch.batchNumber}`,
          productId: product._id,
          productName: product.name,
          category: product.category,
          batchNumber: batch.batchNumber,
          quantity: batch.quantity,
          expiryDate: batch.expiryDate,
          daysLeft,
          level: alertInfo.level,
          color: alertInfo.color,
          priority: alertInfo.priority,
          actions: getRecommendedActions(alertInfo.level, daysLeft, batch.quantity),
          imageUrl: product.imageUrl,
          barcode: product.barcode,
          hasCustomThresholds: effectiveThresholds.isCustom,
        });
        withExpiryAlert.add(String(product._id));
      }
    }

    // Slow sellers: long-life products selling under half a unit a day for 30+ days.
    // (Products that already have an expiry alert are left out, so they don't show twice.)
    const Sale = require('../models/Sale');
    const thirtyDaysAgo = new Date(now.getTime() - 30 * DAY);
    const candidates = products.filter(
      (p) => !p.isPerishable && p.totalQuantity > 5 && !withExpiryAlert.has(String(p._id))
    );
    if (candidates.length > 0) {
      // One query for all their sales, instead of one per product.
      const sold = await Sale.aggregate([
        {
          $match: {
            storeId: new mongoose.Types.ObjectId(String(storeId)),
            productId: { $in: candidates.map((p) => p._id) },
            saleDate: { $gte: thirtyDaysAgo },
          },
        },
        { $group: { _id: '$productId', units: { $sum: '$quantitySold' } } },
      ]);
      const unitsByProduct = new Map(sold.map((s) => [String(s._id), s.units]));

      for (const product of candidates) {
        const totalSold = unitsByProduct.get(String(product._id)) || 0;
        const velocity = totalSold / 30;
        if (velocity >= 0.5) continue;

        const received = (product.batches || [])
          .map((b) => (b.receivedDate ? new Date(b.receivedDate) : null))
          .filter(Boolean);
        const oldest = received.length ? new Date(Math.min(...received)) : new Date(product.createdAt || now);
        const daysInStock = Math.ceil((now - oldest) / DAY);
        if (daysInStock < 30) continue;

        alerts.push({
          alertId: `slow_${product._id}`,
          productId: product._id,
          productName: product.name,
          category: product.category,
          batchNumber: 'N/A',
          quantity: product.totalQuantity,
          expiryDate: null,
          daysLeft: null,
          level: 'slow-moving',
          color: '#9B59B6',
          priority: 2,
          actions: [
            { type: 'promote', label: 'Promote Product', icon: 'megaphone', description: 'Feature in promotions', urgent: false },
            { type: 'markdown', label: 'Apply Discount', icon: 'pricetag', description: 'Boost sales with discount', urgent: false },
            { type: 'review', label: 'Review Pricing', icon: 'analytics', description: 'Check if price is competitive', urgent: false },
          ],
          imageUrl: product.imageUrl,
          barcode: product.barcode,
          hasCustomThresholds: false,
          velocity: velocity.toFixed(2),
          daysInStock,
          salesLast30Days: totalSold,
        });
      }
    }

    // Filters.
    let filtered = alerts;
    if (level && level !== 'all') filtered = filtered.filter((a) => a.level === level);
    if (category && category !== 'all') {
      filtered = filtered.filter((a) => a.category?.toLowerCase() === String(category).toLowerCase());
    }

    // Sort. Slow sellers have no date, so they go after dated alerts of the same priority.
    const days = (a) => (a.daysLeft === null || a.daysLeft === undefined ? Infinity : a.daysLeft);
    filtered.sort((a, b) => {
      if (sortBy === 'quantity') return b.quantity - a.quantity;
      if (sortBy === 'expiry') return days(a) - days(b);
      if (b.priority !== a.priority) return b.priority - a.priority;
      return days(a) - days(b);
    });

    const urgent = alerts.filter((a) => a.priority >= 3).length;
    const summary = {
      total: alerts.length,
      expired: alerts.filter((a) => a.level === 'expired').length,
      critical: alerts.filter((a) => a.level === 'critical').length,
      high: alerts.filter((a) => a.level === 'high').length,
      early: alerts.filter((a) => a.level === 'early').length,
      slowMoving: alerts.filter((a) => a.level === 'slow-moving').length,
      totalUnits: alerts.reduce((sum, a) => sum + (Number(a.quantity) || 0), 0),
      urgentCount: urgent,
      // The app reads this name.
      urgentActions: urgent,
    };

    res.status(200).json({
      success: true,
      data: { alerts: filtered, summary, thresholds, filters: { level, category, sortBy } },
    });
  } catch (error) {
    console.error('Get Alerts Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * @desc    Get alert threshold settings
 * @route   GET /api/alerts/settings
 */
exports.getSettings = async (req, res) => {
  try {
    // Get storeId from authenticated user
    const storeId = req.user.storeId;
    
    let settings = await AlertSettings.findOne({ storeId });
    
    if (!settings) {
      settings = await AlertSettings.create({
        storeId,
        userId: 'admin',
        thresholds: { critical: 7, highUrgency: 14, earlyWarning: 30 }
      });
    }
    
    res.status(200).json({
      success: true,
      data: settings
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * @desc    Update alert threshold settings
 * @route   PUT /api/alerts/settings
 */
exports.updateSettings = async (req, res) => {
  try {
    const { thresholds, notificationSettings } = req.body;
    
    // Get storeId from authenticated user
    const storeId = req.user.storeId;
    
    let settings = await AlertSettings.findOne({ storeId });
    
    if (!settings) {
      settings = new AlertSettings({ 
        storeId,
        userId: 'admin'
      });
    }
    
    if (thresholds) {
      // Validate threshold ordering
      const { critical, highUrgency, earlyWarning } = thresholds;
      
      if (critical >= highUrgency) {
        return res.status(400).json({
          success: false,
          error: 'Critical threshold must be less than High Urgency threshold'
        });
      }
      
      if (highUrgency >= earlyWarning) {
        return res.status(400).json({
          success: false,
          error: 'High Urgency threshold must be less than Early Warning threshold'
        });
      }
      
      settings.thresholds = { ...settings.thresholds, ...thresholds };
    }
    
    if (notificationSettings) {
      settings.notificationSettings = {
        ...settings.notificationSettings,
        ...notificationSettings
      };
    }
    
    await settings.save();
    
    res.status(200).json({
      success: true,
      message: 'Settings updated successfully',
      data: settings
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * @desc    Acknowledge an alert
 * @route   POST /api/alerts/acknowledge
 */
exports.acknowledgeAlert = async (req, res) => {
  try {
    const { alertId, action, notes } = req.body;
    
    // Log acknowledgment (in production, save to AuditLog model)
    console.log(`Alert ${alertId} acknowledged with action: ${action}`, notes);
    
    res.status(200).json({
      success: true,
      message: `Alert acknowledged: ${action}`,
      data: { alertId, action, timestamp: new Date() }
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};