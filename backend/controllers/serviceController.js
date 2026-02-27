const Service = require('../models/Service');
const Merchant = require('../models/Merchant');
const { uploadMultipleImages, deleteMultipleImages } = require('../utils/cloudinary');

// @desc    Create service
// @route   POST /api/services
// @access  Private (Merchant)
exports.createService = async (req, res) => {
  try {
    const merchant = await Merchant.findOne({ user: req.user._id });

    if (!merchant || merchant.status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Only approved merchants can create services'
      });
    }

    // Upload images
    let images = [];
    if (req.files && req.files.length > 0) {
      images = await uploadMultipleImages(req.files, 'growkart/services');
    }

    const serviceData = {
      ...req.body,
      merchant: merchant._id,
      images
    };

    const service = await Service.create(serviceData);

    res.status(201).json({
      success: true,
      message: 'Service created successfully',
      data: service
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating service',
      error: error.message
    });
  }
};

// @desc    Get all services
// @route   GET /api/services
// @access  Public
exports.getAllServices = async (req, res) => {
  try {
    const { category, subcategory, minPrice, maxPrice, search, sort, page = 1, limit = 12 } = req.query;

    let query = { isActive: true };

    // Filters
    if (category) query.category = category;
    if (subcategory) query.subcategory = subcategory;
    if (search) query.name = { $regex: search, $options: 'i' };
    if (minPrice || maxPrice) {
      query['pricing.finalPrice'] = {};
      if (minPrice) query['pricing.finalPrice'].$gte = Number(minPrice);
      if (maxPrice) query['pricing.finalPrice'].$lte = Number(maxPrice);
    }

    // Sort
    let sortOption = {};
    if (sort === 'price-low') sortOption['pricing.finalPrice'] = 1;
    else if (sort === 'price-high') sortOption['pricing.finalPrice'] = -1;
    else if (sort === 'rating') sortOption['stats.averageRating'] = -1;
    else if (sort === 'newest') sortOption.createdAt = -1;
    else sortOption.createdAt = -1;

    const skip = (page - 1) * limit;

    const services = await Service.find(query)
      .populate('merchant', 'businessName badges')
      .sort(sortOption)
      .limit(Number(limit))
      .skip(skip);

    const total = await Service.countDocuments(query);

    res.status(200).json({
      success: true,
      count: services.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      data: services
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching services',
      error: error.message
    });
  }
};

// @desc    Get single service
// @route   GET /api/services/:id
// @access  Public
exports.getServiceById = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id)
      .populate('merchant', 'businessName badges stats operatingHours')
      .populate('reviews');

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    // Increment view count
    service.stats.totalViews += 1;
    await service.save();

    res.status(200).json({
      success: true,
      data: service
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching service',
      error: error.message
    });
  }
};

// @desc    Update service
// @route   PUT /api/services/:id
// @access  Private (Merchant)
exports.updateService = async (req, res) => {
  try {
    let service = await Service.findById(req.params.id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const merchant = await Merchant.findOne({ user: req.user._id });

    // Check ownership
    if (service.merchant.toString() !== merchant._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this service'
      });
    }

    service = await Service.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      message: 'Service updated successfully',
      data: service
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating service',
      error: error.message
    });
  }
};

// @desc    Delete service
// @route   DELETE /api/services/:id
// @access  Private (Merchant)
exports.deleteService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const merchant = await Merchant.findOne({ user: req.user._id });

    // Check ownership
    if (service.merchant.toString() !== merchant._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this service'
      });
    }

    // Delete images from Cloudinary
    if (service.images && service.images.length > 0) {
      const publicIds = service.images.map(img => img.public_id);
      await deleteMultipleImages(publicIds);
    }

    await service.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Service deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting service',
      error: error.message
    });
  }
};

// @desc    Get merchant's services
// @route   GET /api/services/merchant/my-services
// @access  Private (Merchant)
exports.getMerchantServices = async (req, res) => {
  try {
    const merchant = await Merchant.findOne({ user: req.user._id });

    const services = await Service.find({ merchant: merchant._id }).sort('-createdAt');

    res.status(200).json({
      success: true,
      count: services.length,
      data: services
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching services',
      error: error.message
    });
  }
};

// @desc    Get available time slots for a service
// @route   GET /api/services/:id/available-slots
// @access  Public
exports.getAvailableSlots = async (req, res) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a date'
      });
    }

    const service = await Service.findById(req.params.id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    // Get bookings for the given date
    const Booking = require('../models/Booking');
    const bookings = await Booking.find({
      service: service._id,
      bookingDate: new Date(date),
      status: { $nin: ['cancelled', 'refunded'] }
    });

    // Calculate available slots
    const availableSlots = service.availableSlots.map(slot => {
      const bookedCount = bookings.filter(
        b => b.timeSlot.startTime === slot.startTime
      ).length;

      return {
        ...slot.toObject(),
        available: slot.maxBookings - bookedCount,
        isBooked: bookedCount >= slot.maxBookings
      };
    });

    res.status(200).json({
      success: true,
      data: availableSlots
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching available slots',
      error: error.message
    });
  }
};
