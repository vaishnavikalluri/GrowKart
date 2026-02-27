const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getPendingMerchants,
  approveMerchant,
  rejectMerchant,
  suspendMerchant,
  verifySocialProof,
  getAllUsers,
  getAllReviews,
  moderateReview
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

// All routes are protected and admin only
router.use(protect);
router.use(authorize('admin'));


// Dashboard
router.get('/stats', getDashboardStats);

// Merchant Management
router.get('/merchants/pending', getPendingMerchants);
router.put('/merchants/:id/approve', approveMerchant);
router.put('/merchants/:id/reject', rejectMerchant);
router.put('/merchants/:id/suspend', suspendMerchant);
router.put('/merchants/:id/verify-social', verifySocialProof);

// User Management
router.get('/users', getAllUsers);

// Review Moderation
router.get('/reviews', getAllReviews);
router.put('/reviews/:id/moderate', moderateReview);

module.exports = router;
