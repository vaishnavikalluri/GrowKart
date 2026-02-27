const express = require('express');
const router = express.Router();
const {
  createReview,
  getProductReviews,
  getServiceReviews,
  getMerchantReviews,
  markReviewHelpful,
  respondToReview,
  reportReview
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public routes
router.get('/product/:productId', getProductReviews);
router.get('/service/:serviceId', getServiceReviews);
router.get('/merchant/:merchantId', getMerchantReviews);

// Protected routes
router.use(protect);

router.post('/', authorize('customer'), upload.array('images', 3), createReview);
router.post('/:id/helpful', markReviewHelpful);
router.post('/:id/respond', authorize('merchant'), respondToReview);
router.post('/:id/report', reportReview);

module.exports = router;
