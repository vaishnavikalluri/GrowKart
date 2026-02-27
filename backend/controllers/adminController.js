const User = require('../models/User');
const Merchant = require('../models/Merchant');
const Product = require('../models/Product');
const Service = require('../models/Service');
const Order = require('../models/Order');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Payment = require('../models/Payment');
const { sendEmail, emailTemplates } = require('../utils/email');

// @desc    Get dashboard stats
// @route   GET /api/admin/stats
// @access  Private (Admin)
exports.getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'customer' });
    const totalMerchants = await Merchant.countDocuments();
    const pendingMerchants = await Merchant.countDocuments({ status: 'pending' });
    const approvedMerchants = await Merchant.countDocuments({ status: 'approved' });
    const totalProducts = await Product.countDocuments();
    const totalServices = await Service.countDocuments();
    const totalOrders = await Order.countDocuments();
    const totalBookings = await Booking.countDocuments();

    // Revenue calculation
    const orderRevenue = await Order.aggregate([
      { $match: { status: { $nin: ['cancelled', 'refunded'] } } },
      { $group: { _id: null, total: { $sum: '$platformCommission.amount' } } }
    ]);

    const bookingRevenue = await Booking.aggregate([
      { $match: { status: { $nin: ['cancelled', 'refunded'] } } },
      { $group: { _id: null, total: { $sum: '$platformCommission.amount' } } }
    ]);

    const totalRevenue = 
      (orderRevenue[0]?.total || 0) + (bookingRevenue[0]?.total || 0);

    // Recent activity
    const recentOrders = await Order.find()
      .sort('-createdAt')
      .limit(5)
      .populate('customer', 'name');

    const recentMerchants = await Merchant.find({ status: 'pending' })
      .sort('-createdAt')
      .limit(5)
      .populate('user', 'name email');

    res.status(200).json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalMerchants,
          pendingMerchants,
          approvedMerchants,
          totalProducts,
          totalServices,
          totalOrders,
          totalBookings,
          totalRevenue
        },
        recentOrders,
        recentMerchants
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard stats',
      error: error.message
    });
  }
};

// @desc    Get pending merchant applications
// @route   GET /api/admin/merchants/pending
// @access  Private (Admin)
exports.getPendingMerchants = async (req, res) => {
  try {
    const merchants = await Merchant.find({ status: 'pending' })
      .populate('user', 'name email phone')
      .sort('-createdAt');

    res.status(200).json({
      success: true,
      count: merchants.length,
      data: merchants
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching pending merchants',
      error: error.message
    });
  }
};

// @desc    Approve merchant
// @route   PUT /api/admin/merchants/:id/approve
// @access  Private (Admin)
exports.approveMerchant = async (req, res) => {
  try {
    const merchant = await Merchant.findById(req.params.id).populate('user');

    if (!merchant) {
      return res.status(404).json({
        success: false,
        message: 'Merchant not found'
      });
    }

    merchant.status = 'approved';
    merchant.approvedAt = new Date();
    merchant.adminNotes = req.body.notes || '';

    // Update trust badges
    await merchant.updateBadges();

    await merchant.save();

    // Send approval email
    try {
      await sendEmail({
        email: merchant.user.email,
        subject: 'Merchant Account Approved - GrowKart',
        html: emailTemplates.merchantApproved(merchant.user.name, merchant.businessName)
      });
    } catch (error) {
      console.log('Error sending email:', error);
    }

    res.status(200).json({
      success: true,
      message: 'Merchant approved successfully',
      data: merchant
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error approving merchant',
      error: error.message
    });
  }
};

// @desc    Reject merchant
// @route   PUT /api/admin/merchants/:id/reject
// @access  Private (Admin)
exports.rejectMerchant = async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a rejection reason'
      });
    }

    const merchant = await Merchant.findById(req.params.id).populate('user');

    if (!merchant) {
      return res.status(404).json({
        success: false,
        message: 'Merchant not found'
      });
    }

    merchant.status = 'rejected';
    merchant.rejectionReason = reason;
    merchant.adminNotes = req.body.notes || '';

    await merchant.save();

    // Send rejection email
    try {
      await sendEmail({
        email: merchant.user.email,
        subject: 'Merchant Account Application Status - GrowKart',
        html: emailTemplates.merchantRejected(merchant.user.name, reason)
      });
    } catch (error) {
      console.log('Error sending email:', error);
    }

    res.status(200).json({
      success: true,
      message: 'Merchant rejected',
      data: merchant
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error rejecting merchant',
      error: error.message
    });
  }
};

// @desc    Suspend merchant
// @route   PUT /api/admin/merchants/:id/suspend
// @access  Private (Admin)
exports.suspendMerchant = async (req, res) => {
  try {
    const { reason } = req.body;

    const merchant = await Merchant.findById(req.params.id);

    if (!merchant) {
      return res.status(404).json({
        success: false,
        message: 'Merchant not found'
      });
    }

    merchant.status = 'suspended';
    merchant.suspendedAt = new Date();
    merchant.adminNotes = reason;

    await merchant.save();

    res.status(200).json({
      success: true,
      message: 'Merchant suspended successfully',
      data: merchant
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error suspending merchant',
      error: error.message
    });
  }
};

// @desc    Verify social proof
// @route   PUT /api/admin/merchants/:id/verify-social
// @access  Private (Admin)
exports.verifySocialProof = async (req, res) => {
  try {
    const { platform, verified } = req.body;

    const merchant = await Merchant.findById(req.params.id);

    if (!merchant) {
      return res.status(404).json({
        success: false,
        message: 'Merchant not found'
      });
    }

    if (merchant.socialProof[platform]) {
      merchant.socialProof[platform].verified = verified;
      await merchant.updateBadges();
      await merchant.save();

      res.status(200).json({
        success: true,
        message: `Social proof ${verified ? 'verified' : 'unverified'} successfully`,
        data: merchant
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Invalid social platform'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verifying social proof',
      error: error.message
    });
  }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin)
exports.getAllUsers = async (req, res) => {
  try {
    const { role, search } = req.query;

    let query = {};

    if (role) query.role = role;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query).select('-password').sort('-createdAt');

    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching users',
      error: error.message
    });
  }
};

// @desc    Get all reviews (for moderation)
// @route   GET /api/admin/reviews
// @access  Private (Admin)
exports.getAllReviews = async (req, res) => {
  try {
    const { reported } = req.query;

    let query = {};
    if (reported === 'true') {
      query.isReported = true;
    }

    const reviews = await Review.find(query)
      .populate('customer', 'name email')
      .populate('merchant', 'businessName')
      .sort('-createdAt');

    res.status(200).json({
      success: true,
      count: reviews.length,
      data: reviews
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews',
      error: error.message
    });
  }
};

// @desc    Moderate review
// @route   PUT /api/admin/reviews/:id/moderate
// @access  Private (Admin)
exports.moderateReview = async (req, res) => {
  try {
    const { isApproved } = req.body;

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isApproved, isReported: false },
      { new: true }
    );

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Review moderated successfully',
      data: review
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error moderating review',
      error: error.message
    });
  }
};
