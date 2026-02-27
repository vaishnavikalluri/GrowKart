const Booking = require('../models/Booking');
const Service = require('../models/Service');
const Merchant = require('../models/Merchant');
const { sendEmail, emailTemplates } = require('../utils/email');

// @desc    Create booking
// @route   POST /api/bookings
// @access  Private (Customer)
exports.createBooking = async (req, res) => {
  try {
    const { serviceId, bookingDate, timeSlot, serviceLocation, paymentId } = req.body;

    const service = await Service.findById(serviceId).populate('merchant');

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    // Check if slot is available
    const existingBookings = await Booking.countDocuments({
      service: serviceId,
      bookingDate: new Date(bookingDate),
      'timeSlot.startTime': timeSlot.startTime,
      status: { $nin: ['cancelled', 'refunded'] }
    });

    const slot = service.availableSlots.find(s => s.startTime === timeSlot.startTime);

    if (!slot || existingBookings >= slot.maxBookings) {
      return res.status(400).json({
        success: false,
        message: 'Selected time slot is not available'
      });
    }

    const platformCommission = {
      percentage: Number(process.env.PLATFORM_COMMISSION) || 10,
      amount: (service.pricing.finalPrice * (Number(process.env.PLATFORM_COMMISSION) || 10)) / 100
    };

    const booking = await Booking.create({
      customer: req.user._id,
      merchant: service.merchant._id,
      service: serviceId,
      serviceName: service.name,
      serviceImage: service.images[0]?.url || '',
      bookingDate: new Date(bookingDate),
      timeSlot,
      basePrice: service.pricing.finalPrice,
      tax: req.body.tax || 0,
      totalAmount: service.pricing.finalPrice + (req.body.tax || 0),
      platformCommission,
      serviceLocation,
      payment: paymentId,
      timeline: [{
        status: 'pending',
        message: 'Booking request submitted'
      }]
    });

    // Update merchant stats
    const merchant = await Merchant.findById(service.merchant._id);
    merchant.stats.totalBookings += 1;
    merchant.stats.totalRevenue += booking.merchantEarning;
    await merchant.save();

    // Update service stats
    service.stats.totalBookings += 1;
    await service.save();

    // Send email notification
    try {
      await sendEmail({
        email: req.user.email,
        subject: 'Booking Confirmed',
        html: emailTemplates.bookingConfirmed(
          req.user.name,
          booking.bookingNumber,
          service.name,
          new Date(bookingDate).toLocaleDateString()
        )
      });
    } catch (error) {
      console.log('Error sending email:', error);
    }

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating booking',
      error: error.message
    });
  }
};

// @desc    Get all bookings for customer
// @route   GET /api/bookings/my-bookings
// @access  Private (Customer)
exports.getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.user._id })
      .populate('merchant', 'businessName')
      .populate('service', 'name category')
      .sort('-createdAt');

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching bookings',
      error: error.message
    });
  }
};

// @desc    Get single booking
// @route   GET /api/bookings/:id
// @access  Private
exports.getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate('merchant', 'businessName')
      .populate('service', 'name category duration')
      .populate('payment');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check authorization
    if (booking.customer._id.toString() !== req.user._id.toString() && 
        req.user.role !== 'admin') {
      const merchant = await Merchant.findOne({ user: req.user._id });
      if (!merchant || booking.merchant._id.toString() !== merchant._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to view this booking'
        });
      }
    }

    res.status(200).json({
      success: true,
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching booking',
      error: error.message
    });
  }
};

// @desc    Get merchant bookings
// @route   GET /api/bookings/merchant/all
// @access  Private (Merchant)
exports.getMerchantBookings = async (req, res) => {
  try {
    const merchant = await Merchant.findOne({ user: req.user._id });

    const bookings = await Booking.find({ merchant: merchant._id })
      .populate('customer', 'name email phone')
      .populate('service', 'name')
      .sort('bookingDate');

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching bookings',
      error: error.message
    });
  }
};

// @desc    Update booking status (Merchant)
// @route   PUT /api/bookings/:id/status
// @access  Private (Merchant)
exports.updateBookingStatus = async (req, res) => {
  try {
    const { status, message } = req.body;

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const merchant = await Merchant.findOne({ user: req.user._id });

    // Check authorization
    if (booking.merchant.toString() !== merchant._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this booking'
      });
    }

    booking.status = status;
    booking.timeline.push({
      status,
      message: message || `Booking ${status}`
    });

    if (status === 'inProgress') {
      booking.startedAt = new Date();
    } else if (status === 'completed') {
      booking.completedAt = new Date();
    }

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Booking status updated successfully',
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating booking status',
      error: error.message
    });
  }
};

// @desc    Cancel booking
// @route   PUT /api/bookings/:id/cancel
// @access  Private (Customer/Merchant)
exports.cancelBooking = async (req, res) => {
  try {
    const { reason } = req.body;

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if booking can be cancelled
    if (['completed', 'cancelled'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: `Booking cannot be cancelled as it is ${booking.status}`
      });
    }

    booking.status = 'cancelled';
    booking.cancellationReason = reason;
    booking.cancelledBy = req.user.role === 'merchant' ? 'merchant' : 'customer';
    booking.cancelledAt = new Date();

    booking.timeline.push({
      status: 'cancelled',
      message: `Booking cancelled by ${booking.cancelledBy}. Reason: ${reason}`
    });

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error cancelling booking',
      error: error.message
    });
  }
};
