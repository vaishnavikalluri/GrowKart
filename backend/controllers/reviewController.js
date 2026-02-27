const Review = require('../models/Review');
const Order = require('../models/Order');
const Booking = require('../models/Booking');
const { uploadMultipleImages } = require('../utils/cloudinary');

// @desc    Create review
// @route   POST /api/reviews
// @access  Private (Customer)
exports.createReview = async (req, res) => {
  try {
    const { reviewType, productId, serviceId, orderId, bookingId, rating, title, comment } = req.body;

    // Verify purchase/booking
    let isVerified = false;
    let merchantId;

    if (reviewType === 'product' && orderId) {
      const order = await Order.findById(orderId);
      if (order && order.customer.toString() === req.user._id.toString() && order.status === 'delivered') {
        isVerified = true;
        merchantId = order.merchant;
      }
    } else if (reviewType === 'service' && bookingId) {
      const booking = await Booking.findById(bookingId);
      if (booking && booking.customer.toString() === req.user._id.toString() && booking.status === 'completed') {
        isVerified = true;
        merchantId = booking.merchant;
      }
    }

    // Upload images if any
    let images = [];
    if (req.files && req.files.length > 0) {
      images = await uploadMultipleImages(req.files, 'growkart/reviews');
    }

    const reviewData = {
      customer: req.user._id,
      merchant: merchantId,
      reviewType,
      rating,
      title,
      comment,
      images,
      isVerifiedPurchase: isVerified
    };

    if (reviewType === 'product') {
      reviewData.product = productId;
      reviewData.order = orderId;
    } else {
      reviewData.service = serviceId;
      reviewData.booking = bookingId;
    }

    const review = await Review.create(reviewData);

    // Mark order/booking as reviewed
    if (orderId) {
      await Order.findByIdAndUpdate(orderId, { isReviewed: true });
    } else if (bookingId) {
      await Booking.findByIdAndUpdate(bookingId, { isReviewed: true });
    }

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: review
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating review',
      error: error.message
    });
  }
};

// @desc    Get product reviews
// @route   GET /api/reviews/product/:productId
// @access  Public
exports.getProductReviews = async (req, res) => {
  try {
    const { sort = 'newest' } = req.query;

    let sortOption = {};
    if (sort === 'newest') sortOption.createdAt = -1;
    else if (sort === 'oldest') sortOption.createdAt = 1;
    else if (sort === 'highest') sortOption.rating = -1;
    else if (sort === 'lowest') sortOption.rating = 1;
    else if (sort === 'helpful') sortOption.helpfulVotes = -1;

    const reviews = await Review.find({
      product: req.params.productId,
      isApproved: true
    })
      .populate('customer', 'name avatar')
      .sort(sortOption);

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

// @desc    Get service reviews
// @route   GET /api/reviews/service/:serviceId
// @access  Public
exports.getServiceReviews = async (req, res) => {
  try {
    const { sort = 'newest' } = req.query;

    let sortOption = {};
    if (sort === 'newest') sortOption.createdAt = -1;
    else if (sort === 'oldest') sortOption.createdAt = 1;
    else if (sort === 'highest') sortOption.rating = -1;
    else if (sort === 'lowest') sortOption.rating = 1;
    else if (sort === 'helpful') sortOption.helpfulVotes = -1;

    const reviews = await Review.find({
      service: req.params.serviceId,
      isApproved: true
    })
      .populate('customer', 'name avatar')
      .sort(sortOption);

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

// @desc    Get merchant reviews
// @route   GET /api/reviews/merchant/:merchantId
// @access  Public
exports.getMerchantReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      merchant: req.params.merchantId,
      isApproved: true
    })
      .populate('customer', 'name avatar')
      .sort('-createdAt')
      .limit(20);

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

// @desc    Mark review as helpful
// @route   POST /api/reviews/:id/helpful
// @access  Private
exports.markReviewHelpful = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if already voted
    if (review.votedBy.includes(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You have already marked this review as helpful'
      });
    }

    review.helpfulVotes += 1;
    review.votedBy.push(req.user._id);

    await review.save();

    res.status(200).json({
      success: true,
      message: 'Review marked as helpful',
      data: review
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error marking review as helpful',
      error: error.message
    });
  }
};

// @desc    Merchant response to review
// @route   POST /api/reviews/:id/respond
// @access  Private (Merchant)
exports.respondToReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    const Merchant = require('../models/Merchant');
    const merchant = await Merchant.findOne({ user: req.user._id });

    // Check if review is for this merchant
    if (review.merchant.toString() !== merchant._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to respond to this review'
      });
    }

    review.merchantResponse = {
      comment: req.body.comment,
      respondedAt: new Date()
    };

    await review.save();

    res.status(200).json({
      success: true,
      message: 'Response added successfully',
      data: review
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error responding to review',
      error: error.message
    });
  }
};

// @desc    Report review
// @route   POST /api/reviews/:id/report
// @access  Private
exports.reportReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    review.isReported = true;
    review.reportReason = req.body.reason;

    await review.save();

    res.status(200).json({
      success: true,
      message: 'Review reported successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error reporting review',
      error: error.message
    });
  }
};
