const express = require('express');
const router = express.Router();
const {
  getWishlist,
  addProductToWishlist,
  addServiceToWishlist,
  removeProductFromWishlist,
  removeServiceFromWishlist,
  clearWishlist
} = require('../controllers/wishlistController');
const { protect, authorize } = require('../middleware/auth');

// Protected routes (Customer only)
router.use(protect);
router.use(authorize('customer'));

router.get('/', getWishlist);
router.post('/add-product/:productId', addProductToWishlist);
router.post('/add-service/:serviceId', addServiceToWishlist);
router.delete('/remove-product/:productId', removeProductFromWishlist);
router.delete('/remove-service/:serviceId', removeServiceFromWishlist);
router.delete('/clear', clearWishlist);

module.exports = router;
