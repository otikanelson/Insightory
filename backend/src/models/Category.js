// backend/src/models/Category.js
// Admin-managed product categories with optional alert thresholds

const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema({
  // Each shop has its own categories; nothing is shared between shops.
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: [true, 'Store ID is required'],
  },
  name: { 
    type: String, 
    required: true, 
    trim: true 
  },
  
  // Optional category-specific alert thresholds
  customAlertThresholds: {
    enabled: { type: Boolean, default: false },
    critical: { type: Number, default: null, min: 1, max: 30 },
    highUrgency: { type: Number, default: null, min: 1, max: 60 },
    earlyWarning: { type: Number, default: null, min: 1, max: 90 },
  },
  
  // Metadata
  productCount: { type: Number, default: 0 }, // Cached count of products in this category
  createdBy: { type: String, default: 'admin' },
  
}, { timestamps: true });

// A name can be used once per shop (two shops can both have "Dairy").
CategorySchema.index({ storeId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Category', CategorySchema);