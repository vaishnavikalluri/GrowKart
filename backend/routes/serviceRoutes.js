const express = require('express');
const router = express.Router();
const {
  createService,
  getAllServices,
  getServiceById,
  updateService,
  deleteService,
  getMerchantServices,
  getAvailableSlots
} = require('../controllers/serviceController');
const { protect, authorize, verifiedMerchant } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public routes
router.get('/', getAllServices);
router.get('/:id', getServiceById);
router.get('/:id/available-slots', getAvailableSlots);

// Protected routes (Merchant only)
router.use(protect);
router.use(authorize('merchant'));

router.post('/', verifiedMerchant, upload.array('images', 5), createService);
router.get('/merchant/my-services', getMerchantServices);
router.put('/:id', verifiedMerchant, updateService);
router.delete('/:id', verifiedMerchant, deleteService);

module.exports = router;
