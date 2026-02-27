const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrderById,
  getMerchantOrders,
  updateOrderStatus,
  cancelOrder
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

// Protected routes
router.use(protect);

// Customer routes
router.post('/', authorize('customer'), createOrder);
router.get('/my-orders', authorize('customer'), getMyOrders);

// Merchant routes
router.get('/merchant/all', authorize('merchant'), getMerchantOrders);
router.put('/:id/status', authorize('merchant'), updateOrderStatus);

// Shared routes
router.get('/:id', getOrderById);
router.put('/:id/cancel', cancelOrder);

module.exports = router;
