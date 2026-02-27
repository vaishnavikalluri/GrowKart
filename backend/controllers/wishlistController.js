const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const Service = require('../models/Service');

// @desc    Get wishlist
// @route   GET /api/wishlist
// @access  Private (Customer)
exports.getWishlist = async (req, res) => {
  try {
    let wishlist = await Wishlist.findOne({ customer: req.user._id })
      .populate({
        path: 'products.product',
        select: 'name images finalPrice stock category'
      })
      .populate({
        path: 'services.service',
        select: 'name images pricing category'
      });

    if (!wishlist) {
      wishlist = await Wishlist.create({
        customer: req.user._id,
        products: [],
        services: []
      });
    }

    res.status(200).json({
      success: true,
      data: wishlist
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching wishlist',
      error: error.message
    });
  }
};

// @desc    Add product to wishlist
// @route   POST /api/wishlist/add-product/:productId
// @access  Private (Customer)
exports.addProductToWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    let wishlist = await Wishlist.findOne({ customer: req.user._id });

    if (!wishlist) {
      wishlist = await Wishlist.create({
        customer: req.user._id,
        products: [],
        services: []
      });
    }

    // Check if already in wishlist
    const exists = wishlist.products.some(
      item => item.product.toString() === productId
    );

    if (exists) {
      return res.status(400).json({
        success: false,
        message: 'Product already in wishlist'
      });
    }

    wishlist.products.push({ product: productId });
    await wishlist.save();

    wishlist = await Wishlist.findOne({ customer: req.user._id }).populate({
      path: 'products.product',
      select: 'name images finalPrice stock'
    });

    res.status(200).json({
      success: true,
      message: 'Product added to wishlist',
      data: wishlist
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding product to wishlist',
      error: error.message
    });
  }
};

// @desc    Add service to wishlist
// @route   POST /api/wishlist/add-service/:serviceId
// @access  Private (Customer)
exports.addServiceToWishlist = async (req, res) => {
  try {
    const { serviceId } = req.params;

    const service = await Service.findById(serviceId);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    let wishlist = await Wishlist.findOne({ customer: req.user._id });

    if (!wishlist) {
      wishlist = await Wishlist.create({
        customer: req.user._id,
        products: [],
        services: []
      });
    }

    // Check if already in wishlist
    const exists = wishlist.services.some(
      item => item.service.toString() === serviceId
    );

    if (exists) {
      return res.status(400).json({
        success: false,
        message: 'Service already in wishlist'
      });
    }

    wishlist.services.push({ service: serviceId });
    await wishlist.save();

    wishlist = await Wishlist.findOne({ customer: req.user._id }).populate({
      path: 'services.service',
      select: 'name images pricing'
    });

    res.status(200).json({
      success: true,
      message: 'Service added to wishlist',
      data: wishlist
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding service to wishlist',
      error: error.message
    });
  }
};

// @desc    Remove product from wishlist
// @route   DELETE /api/wishlist/remove-product/:productId
// @access  Private (Customer)
exports.removeProductFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    const wishlist = await Wishlist.findOne({ customer: req.user._id });

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: 'Wishlist not found'
      });
    }

    wishlist.products = wishlist.products.filter(
      item => item.product.toString() !== productId
    );

    await wishlist.save();

    res.status(200).json({
      success: true,
      message: 'Product removed from wishlist',
      data: wishlist
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error removing product from wishlist',
      error: error.message
    });
  }
};

// @desc    Remove service from wishlist
// @route   DELETE /api/wishlist/remove-service/:serviceId
// @access  Private (Customer)
exports.removeServiceFromWishlist = async (req, res) => {
  try {
    const { serviceId } = req.params;

    const wishlist = await Wishlist.findOne({ customer: req.user._id });

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: 'Wishlist not found'
      });
    }

    wishlist.services = wishlist.services.filter(
      item => item.service.toString() !== serviceId
    );

    await wishlist.save();

    res.status(200).json({
      success: true,
      message: 'Service removed from wishlist',
      data: wishlist
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error removing service from wishlist',
      error: error.message
    });
  }
};

// @desc    Clear wishlist
// @route   DELETE /api/wishlist/clear
// @access  Private (Customer)
exports.clearWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOneAndUpdate(
      { customer: req.user._id },
      { products: [], services: [] },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Wishlist cleared successfully',
      data: wishlist
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error clearing wishlist',
      error: error.message
    });
  }
};
