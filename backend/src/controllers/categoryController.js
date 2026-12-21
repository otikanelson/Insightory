// backend/src/controllers/categoryController.js
// Admin category management controller

const Category = require('../models/Category');
const Product = require('../models/Product');
const GlobalProduct = require('../models/GlobalProduct');

// Exact, case-insensitive name match. Escapes the name so characters like "(" or "+" can't break the search.
const sameName = (name) => new RegExp(`^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

// The signed-in user's shop. Every category query is limited to it.
const shopOf = (req) => req.user && req.user.storeId;

/**
 * @desc    Get all categories
 * @route   GET /api/categories
 */
exports.getCategories = async (req, res) => {
  try {
    const categories = await Category.find({ storeId: shopOf(req) }).sort({ name: 1 }).lean();
    
    // Get product counts for all categories in a single aggregation query
    const productCounts = await Product.aggregate([
      { $match: req.tenantFilter },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    
    // Create a map for quick lookup
    const countMap = {};
    productCounts.forEach(item => {
      countMap[item._id] = item.count;
    });
    
    // Add product count to each category
    const categoriesWithCount = categories.map(category => ({
      ...category,
      productCount: countMap[category.name] || 0
    }));
    
    res.status(200).json({
      success: true,
      data: categoriesWithCount
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * @desc    Create new category
 * @route   POST /api/categories
 */
exports.createCategory = async (req, res) => {
  try {
    const { name, customAlertThresholds } = req.body;
    
    if (!name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Category name is required'
      });
    }
    
    // Check if category already exists in this shop (case-insensitive)
    const existingCategory = await Category.findOne({ 
      storeId: shopOf(req),
      name: sameName(name)
    });
    
    if (existingCategory) {
      return res.status(400).json({
        success: false,
        error: 'Category already exists'
      });
    }
    
    // Validate thresholds if provided
    if (customAlertThresholds?.enabled) {
      const { critical, highUrgency, earlyWarning } = customAlertThresholds;
      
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
    }
    
    const category = await Category.create({
      storeId: shopOf(req),
      name: name.trim(),
      customAlertThresholds: customAlertThresholds || { enabled: false }
    });
    
    res.status(201).json({
      success: true,
      data: category
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * @desc    Update category
 * @route   PUT /api/categories/:id
 */
exports.updateCategory = async (req, res) => {
  try {
    const { name, customAlertThresholds } = req.body;
    
    const category = await Category.findOne({ _id: req.params.id, storeId: shopOf(req) });
    
    if (!category) {
      return res.status(404).json({
        success: false,
        error: 'Category not found'
      });
    }
    
    // If name is being changed, check for duplicates
    if (name && name.trim() !== category.name) {
      const existingCategory = await Category.findOne({ 
        storeId: shopOf(req),
        name: sameName(name),
        _id: { $ne: req.params.id }
      });
      
      if (existingCategory) {
        return res.status(400).json({
          success: false,
          error: 'Category name already exists'
        });
      }
      
      // Update all products with old category name (filtered by store)
      const productUpdateQuery = {
        category: category.name,
        ...req.tenantFilter
      };
      await Product.updateMany(
        productUpdateQuery,
        { category: name.trim() }
      );
      
      // Same for this shop's registered products
      await GlobalProduct.updateMany(
        { category: category.name, storeId: shopOf(req) },
        { category: name.trim() }
      );
      
      category.name = name.trim();
    }
    
    // Update thresholds if provided
    if (customAlertThresholds !== undefined) {
      if (customAlertThresholds.enabled) {
        const { critical, highUrgency, earlyWarning } = customAlertThresholds;
        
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
      }
      
      category.customAlertThresholds = customAlertThresholds;
    }
    
    await category.save();
    
    res.status(200).json({
      success: true,
      data: category
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * @desc    Delete category
 * @route   DELETE /api/categories/:id
 */
exports.deleteCategory = async (req, res) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, storeId: shopOf(req) });
    
    if (!category) {
      return res.status(404).json({
        success: false,
        error: 'Category not found'
      });
    }
    
    // Check if any products use this category (filtered by store)
    const productQuery = {
      category: category.name,
      ...req.tenantFilter
    };
    const productCount = await Product.countDocuments(productQuery);
    const globalProductCount = await GlobalProduct.countDocuments({ category: category.name, storeId: shopOf(req) });
    const totalCount = productCount + globalProductCount;
    
    if (totalCount > 0) {
      return res.status(400).json({
        success: false,
        error: `Cannot delete category. ${productCount} inventory product(s) and ${globalProductCount} global product(s) are using this category.`
      });
    }
    
    await category.deleteOne();
    
    res.status(200).json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

/**
 * @desc    Update product counts for all categories
 * @route   POST /api/categories/sync-counts
 */
exports.syncProductCounts = async (req, res) => {
  try {
    const categories = await Category.find({ storeId: shopOf(req) });
    
    for (const category of categories) {
      // Count products filtered by store
      const query = {
        category: category.name,
        ...req.tenantFilter
      };
      const count = await Product.countDocuments(query);
      category.productCount = count;
      await category.save();
    }
    
    res.status(200).json({
      success: true,
      message: 'Product counts synchronized'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};