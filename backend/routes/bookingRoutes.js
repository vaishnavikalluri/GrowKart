const express = require('express');
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  getBookingById,
  getMerchantBookings,
  updateBookingStatus,
  cancelBooking
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');

// Protected routes
router.use(protect);

// Customer routes
router.post('/', authorize('customer'), createBooking);
router.get('/my-bookings', authorize('customer'), getMyBookings);

// Merchant routes
router.get('/merchant/all', authorize('merchant'), getMerchantBookings);
router.put('/:id/status', authorize('merchant'), updateBookingStatus);

// Shared routes
router.get('/:id', getBookingById);
router.put('/:id/cancel', cancelBooking);

module.exports = router;
