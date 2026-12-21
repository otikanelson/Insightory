const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authenticate = require('../middleware/authenticate');
const tenantFilter = require('../middleware/tenantFilter');
const { track, simple } = require('../middleware/activityLog');

// Log when routes are loaded
console.log('🔐 Auth routes module loaded');

// Public routes (no authentication required)

// Login
router.post('/login', track('sign_in', () => ({ summary: 'Signed in' })), (req, res, next) => {
  console.log('🔐 Login route hit!');
  authController.login(req, res, next);
});

// Debug endpoint - catch GET requests to /login
router.get('/login', (req, res) => {
  console.log('⚠️ GET request to /login - should be POST');
  res.status(405).json({
    success: false,
    error: 'Method not allowed. Use POST instead of GET',
    hint: 'The login endpoint requires a POST request with pin and role in the body'
  });
});

// Setup admin (first-time)
router.post('/setup', authController.setupAdmin);

// Check if setup is complete
router.get('/setup/status', authController.checkSetup);

// Verify admin PIN for a specific store (used by staff to access admin pages)
router.post('/verify-admin-pin', authController.verifyAdminPin);

// Verify admin Security PIN for sensitive operations (product registration/deletion)
router.post('/verify-admin-security-pin', authController.verifyAdminSecurityPin);

// Get admin info by store ID (used by staff to display admin name)
router.get('/admin-info/:storeId', authController.getAdminInfo);

// Check if admin has security PIN set (used by staff before registering products)
router.get('/check-admin-security-pin/:storeId', authController.checkAdminSecurityPin);

// Staff management
router.post('/staff', authenticate, tenantFilter, track('staff_added', (req) => ({ summary: `Added ${req.body.name || 'a staff member'}` })), authController.createStaff);
router.post('/staff/join', authController.joinStore); // Public - staff joining existing store
router.post('/staff/verify-store', authController.verifyStore); // Public - verify store + admin PIN
router.get('/staff', authenticate, tenantFilter, authController.getStaff);
router.get('/staff/:id', authenticate, tenantFilter, authController.getStaffById);
router.put('/staff/:id', authenticate, tenantFilter, authController.updateStaff);
router.patch('/staff/:id/permissions', authenticate, tenantFilter, track('permissions_changed', (req) => ({ summary: 'Changed what a staff member can do', details: { staffId: req.params.id, permissions: req.body.permissions } })), authController.updateStaffPermissions);
// A staff member deleting their own account. This must come before '/staff/:id', or Express
// reads "account" as a staff id and sends the request to the owner-only delete instead.
router.delete('/staff/account', authenticate, authController.deleteStaffAccount);
router.delete('/staff/:id', authenticate, tenantFilter, track('staff_removed', simple('Removed a staff member')), authController.deleteStaff);

// Admin impersonate staff
router.get('/staff/:staffId/activity', authenticate, tenantFilter, authController.getStaffActivity);

// Update admin PIN
router.put('/admin/pin', authenticate, authController.updateAdminPin);

// Remove admin security PIN (clears it from DB)
router.delete('/admin/security-pin', authenticate, authController.removeAdminSecurityPin);

// Emergency: reset security PIN using login PIN as verification
router.post('/admin/reset-security-pin', authenticate, authController.resetSecurityPinWithLoginPin);

// Delete accounts
router.delete('/admin/account', authenticate, authController.deleteAdminAccount);

// Shop codes: find a shop, pick yourself, ask to join (public)
const shopAccess = require('../controllers/shopAccessController');
router.get('/shops/:code', shopAccess.getShopByCode);
router.post('/shops/:code/join', shopAccess.requestToJoin);

// Shop codes: owner only
router.get('/shop/code', authenticate, tenantFilter, shopAccess.getMyShopCode);
router.post('/shop/code/reset', authenticate, tenantFilter, shopAccess.resetMyShopCode);
router.get('/shop/pending', authenticate, tenantFilter, shopAccess.getPending);
router.post('/shop/pending/:id/approve', authenticate, tenantFilter, track('staff_approved', simple('Let a new staff member in')), shopAccess.approve);
router.delete('/shop/pending/:id', authenticate, tenantFilter, shopAccess.decline);

module.exports = router;
