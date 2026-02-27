const express = require('express');
const router = express.Router();
const {
  getMerchantProfile,
  updateMerchantProfile,
  uploadBusinessImage,
  uploadVerificationDocuments,
  getDashboardStats,
  getAllMerchants,
  getMerchantById
} = require('../controllers/merchantController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public routes
router.get('/', getAllMerchants);
router.get('/:id', getMerchantById);

// Protected routes (Merchant only)
router.use(protect);
router.use(authorize('merchant'));

router.get('/profile/me', getMerchantProfile);
router.put('/profile/update', updateMerchantProfile);
router.post('/upload-business-image', upload.single('image'), uploadBusinessImage);
router.post('/upload-documents', upload.single('document'), uploadVerificationDocuments);
router.get('/dashboard/stats', getDashboardStats);

module.exports = router;
