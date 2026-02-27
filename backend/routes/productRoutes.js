const express = require('express');
const router = express.Router();
const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getMerchantProducts
} = require('../controllers/productController');
const { protect, authorize, verifiedMerchant } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public routes
router.get('/', getAllProducts);
router.get('/:id', getProductById);

// Protected routes (Merchant only)
router.use(protect);
router.use(authorize('merchant'));

router.post('/', verifiedMerchant, upload.array('images', 5), createProduct);
router.get('/merchant/my-products', getMerchantProducts);
router.put('/:id', verifiedMerchant, updateProduct);
router.delete('/:id', verifiedMerchant, deleteProduct);

module.exports = router;
