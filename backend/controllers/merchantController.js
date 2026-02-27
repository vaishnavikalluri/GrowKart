const Merchant = require('../models/Merchant');
const User = require('../models/User');
const { uploadImage, deleteImage } = require('../utils/cloudinary');
const { sendEmail, emailTemplates } = require('../utils/email');

// @desc    Get merchant profile
// @route   GET /api/merchants/profile
// @access  Private (Merchant)
exports.getMerchantProfile = async (req, res) => {
  try {
    const merchant = await Merchant.findOne({ user: req.user._id }).populate('user', 'name email phone');

    if (!merchant) {
      return res.status(404).json({
        success: false,
        message: 'Merchant profile not found'
      });
    }

    res.status(200).json({
      success: true,
      data: merchant
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching merchant profile',
      error: error.message
    });
  }
};

// @desc    Update merchant profile
// @route   PUT /api/merchants/profile
// @access  Private (Merchant)
exports.updateMerchantProfile = async (req, res) => {
  try {
    const merchant = await Merchant.findOne({ user: req.user._id });

    if (!merchant) {
      return res.status(404).json({
        success: false,
        message: 'Merchant profile not found'
      });
    }

    const { businessName, description, accountType, operatingHours, bankDetails, socialProof } = req.body;

    if (businessName) merchant.businessName = businessName;
    if (description) merchant.description = description;
    if (accountType) merchant.accountType = accountType;
    if (operatingHours) merchant.operatingHours = operatingHours;
    if (bankDetails) merchant.bankDetails = { ...merchant.bankDetails, ...bankDetails };
    if (socialProof) merchant.socialProof = { ...merchant.socialProof, ...socialProof };

    await merchant.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: merchant
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating merchant profile',
      error: error.message
    });
  }
};

// @desc    Upload business image
// @route   POST /api/merchants/upload-business-image
// @access  Private (Merchant)
exports.uploadBusinessImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image'
      });
    }

    const merchant = await Merchant.findOne({ user: req.user._id });

    // Delete old image if exists
    if (merchant.businessImage && merchant.businessImage.public_id) {
      await deleteImage(merchant.businessImage.public_id);
    }

    // Upload new image
    const result = await uploadImage(req.file.buffer, 'growkart/merchants');

    merchant.businessImage = {
      url: result.url,
      public_id: result.public_id
    };

    await merchant.save();

    res.status(200).json({
      success: true,
      message: 'Business image uploaded successfully',
      data: merchant.businessImage
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error uploading business image',
      error: error.message
    });
  }
};

// @desc    Upload verification documents
// @route   POST /api/merchants/upload-documents
// @access  Private (Merchant)
exports.uploadVerificationDocuments = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a document'
      });
    }

    const merchant = await Merchant.findOne({ user: req.user._id });
    const { documentType } = req.body;

    if (!['aadhaar', 'pan', 'drivingLicense'].includes(documentType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document type'
      });
    }

    // Upload document
    const result = await uploadImage(req.file.buffer, 'growkart/documents');

    merchant.verificationDocuments.governmentId = {
      type: documentType,
      url: result.url,
      public_id: result.public_id,
      verified: false
    };

    await merchant.save();

    res.status(200).json({
      success: true,
      message: 'Document uploaded successfully',
      data: merchant.verificationDocuments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error uploading document',
      error: error.message
    });
  }
};

// @desc    Get merchant dashboard stats
// @route   GET /api/merchants/dashboard-stats
// @access  Private (Merchant)
exports.getDashboardStats = async (req, res) => {
  try {
    const merchant = await Merchant.findOne({ user: req.user._id });

    if (!merchant) {
      return res.status(404).json({
        success: false,
        message: 'Merchant profile not found'
      });
    }

    const stats = {
      totalOrders: merchant.stats.totalOrders,
      totalBookings: merchant.stats.totalBookings,
      totalRevenue: merchant.stats.totalRevenue,
      averageRating: merchant.stats.averageRating,
      totalReviews: merchant.stats.totalReviews,
      status: merchant.status,
      badges: merchant.badges
    };

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard stats',
      error: error.message
    });
  }
};

// @desc    Get all merchants (for customers)
// @route   GET /api/merchants
// @access  Public
exports.getAllMerchants = async (req, res) => {
  try {
    const { accountType, search, sort } = req.query;

    let query = { status: 'approved' };

    if (accountType) {
      query.accountType = accountType;
    }

    if (search) {
      query.businessName = { $regex: search, $options: 'i' };
    }

    let merchants = await Merchant.find(query).populate('user', 'name email');

    // Sorting
    if (sort === 'rating') {
      merchants = merchants.sort((a, b) => b.stats.averageRating - a.stats.averageRating);
    } else if (sort === 'newest') {
      merchants = merchants.sort((a, b) => b.createdAt - a.createdAt);
    }

    res.status(200).json({
      success: true,
      count: merchants.length,
      data: merchants
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching merchants',
      error: error.message
    });
  }
};

// @desc    Get single merchant (for customers)
// @route   GET /api/merchants/:id
// @access  Public
exports.getMerchantById = async (req, res) => {
  try {
    const merchant = await Merchant.findById(req.params.id)
      .populate('user', 'name email');

    if (!merchant || merchant.status !== 'approved') {
      return res.status(404).json({
        success: false,
        message: 'Merchant not found'
      });
    }

    res.status(200).json({
      success: true,
      data: merchant
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching merchant',
      error: error.message
    });
  }
};
