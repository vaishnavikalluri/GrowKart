const Payment = require('../models/Payment');
const Order = require('../models/Order');
const Booking = require('../models/Booking');
const { createRazorpayOrder, verifyRazorpaySignature, createRefund } = require('../utils/razorpay');

// @desc    Create payment order (Razorpay)
// @route   POST /api/payments/create-order
// @access  Private
exports.createPaymentOrder = async (req, res) => {
  try {
    const { amount, referenceType, referenceId } = req.body;

    if (!amount || !referenceType || !referenceId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide amount, referenceType, and referenceId'
      });
    }

    // Create Razorpay order
    const razorpayOrder = await createRazorpayOrder(
      amount,
      'INR',
      `${referenceType}_${referenceId}`
    );

    // Get merchant from reference
    let merchantId;
    if (referenceType === 'order') {
      const order = await Order.findById(referenceId);
      merchantId = order.merchant;
    } else if (referenceType === 'booking') {
      const booking = await Booking.findById(referenceId);
      merchantId = booking.merchant;
    }

    // Create payment record
    const payment = await Payment.create({
      transactionId: razorpayOrder.id,
      customer: req.user._id,
      merchant: merchantId,
      referenceType,
      referenceId,
      amount,
      gateway: 'razorpay',
      gatewayOrderId: razorpayOrder.id,
      method: 'card', // Will be updated after payment
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      data: {
        orderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        paymentId: payment._id,
        keyId: process.env.RAZORPAY_KEY_ID
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating payment order',
      error: error.message
    });
  }
};

// @desc    Verify payment (Razorpay)
// @route   POST /api/payments/verify
// @access  Private
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, paymentId } = req.body;

    // Verify signature
    const isValid = verifyRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment signature'
      });
    }

    // Update payment record
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found'
      });
    }

    payment.status = 'completed';
    payment.gatewayPaymentId = razorpay_payment_id;
    payment.gatewaySignature = razorpay_signature;
    payment.paidAt = new Date();

    await payment.save();

    // Update order/booking payment reference
    if (payment.referenceType === 'order') {
      await Order.findByIdAndUpdate(payment.referenceId, {
        payment: payment._id,
        'timeline': {
          $push: {
            status: 'confirmed',
            message: 'Payment received'
          }
        }
      });
    } else if (payment.referenceType === 'booking') {
      await Booking.findByIdAndUpdate(payment.referenceId, {
        payment: payment._id
      });
    }

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully',
      data: payment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verifying payment',
      error: error.message
    });
  }
};

// @desc    Handle payment failure
// @route   POST /api/payments/failure
// @access  Private
exports.handlePaymentFailure = async (req, res) => {
  try {
    const { paymentId, reason } = req.body;

    const payment = await Payment.findById(paymentId);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found'
      });
    }

    payment.status = 'failed';
    payment.failureReason = reason;

    await payment.save();

    res.status(200).json({
      success: true,
      message: 'Payment failure recorded',
      data: payment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error handling payment failure',
      error: error.message
    });
  }
};

// @desc    Initiate refund
// @route   POST /api/payments/:id/refund
// @access  Private (Admin)
exports.initiateRefund = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    if (payment.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Only completed payments can be refunded'
      });
    }

    const { amount, reason } = req.body;

    // Create refund in Razorpay
    const refund = await createRefund(payment.gatewayPaymentId, amount || payment.amount);

    payment.status = 'refunded';
    payment.refundAmount = amount || payment.amount;
    payment.refundReason = reason;
    payment.refundId = refund.id;
    payment.refundedAt = new Date();

    await payment.save();

    // Update order/booking status
    if (payment.referenceType === 'order') {
      await Order.findByIdAndUpdate(payment.referenceId, {
        status: 'refunded'
      });
    } else if (payment.referenceType === 'booking') {
      await Booking.findByIdAndUpdate(payment.referenceId, {
        status: 'refunded'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Refund initiated successfully',
      data: payment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error initiating refund',
      error: error.message
    });
  }
};

// @desc    Get payment details
// @route   GET /api/payments/:id
// @access  Private
exports.getPaymentById = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('merchant', 'businessName');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // Check authorization
    if (payment.customer._id.toString() !== req.user._id.toString() && 
        req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this payment'
      });
    }

    res.status(200).json({
      success: true,
      data: payment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching payment',
      error: error.message
    });
  }
};

// @desc    Get customer payment history
// @route   GET /api/payments/my-payments
// @access  Private (Customer)
exports.getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ customer: req.user._id })
      .populate('merchant', 'businessName')
      .sort('-createdAt');

    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching payments',
      error: error.message
    });
  }
};
