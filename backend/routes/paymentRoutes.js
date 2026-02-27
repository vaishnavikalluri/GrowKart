const express = require('express');
const router = express.Router();
const {
  createPaymentOrder,
  verifyPayment,
  handlePaymentFailure,
  initiateRefund,
  getPaymentById,
  getMyPayments
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

// Protected routes
router.use(protect);

router.post('/create-order', createPaymentOrder);
router.post('/verify', verifyPayment);
router.post('/failure', handlePaymentFailure);
router.get('/my-payments', authorize('customer'), getMyPayments);
router.get('/:id', getPaymentById);

// Admin only
router.post('/:id/refund', authorize('admin'), initiateRefund);

module.exports = router;
