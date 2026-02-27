const Product = require('../models/Product');
const Merchant = require('../models/Merchant');
const { uploadMultipleImages, deleteMultipleImages } = require('../utils/cloudinary');

// @desc    Create product
// @route   POST /api/products
// @access  Private (Merchant)
exports.createProduct = async (req, res) => {
  try {
    const merchant = await Merchant.findOne({ user: req.user._id });

    if (!merchant || merchant.status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Only approved merchants can create products'
      });
    }

    // Upload images
    let images = [];
    if (req.files && req.files.length > 0) {
      images = await uploadMultipleImages(req.files, 'growkart/products');
    }

    const productData = {
      ...req.body,
      merchant: merchant._id,
      images
    };

    const product = await Product.create(productData);

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating product',
      error: error.message
    });
  }
};

// @desc    Get all products
// @route   GET /api/products
// @access  Public
exports.getAllProducts = async (req, res) => {
  try {
    const { category, subcategory, minPrice, maxPrice, search, sort, page = 1, limit = 12 } = req.query;

    let query = { isActive: true };

    // Filters
    if (category) query.category = category;
    if (subcategory) query.subcategory = subcategory;
    if (search) query.name = { $regex: search, $options: 'i' };
    if (minPrice || maxPrice) {
      query.finalPrice = {};
      if (minPrice) query.finalPrice.$gte = Number(minPrice);
      if (maxPrice) query.finalPrice.$lte = Number(maxPrice);
    }

    // Sort
    let sortOption = {};
    if (sort === 'price-low') sortOption.finalPrice = 1;
    else if (sort === 'price-high') sortOption.finalPrice = -1;
    else if (sort === 'rating') sortOption['stats.averageRating'] = -1;
    else if (sort === 'newest') sortOption.createdAt = -1;
    else sortOption.createdAt = -1;

    const skip = (page - 1) * limit;

    const products = await Product.find(query)
      .populate('merchant', 'businessName badges')
      .sort(sortOption)
      .limit(Number(limit))
      .skip(skip);

    const total = await Product.countDocuments(query);

    res.status(200).json({
      success: true,
      count: products.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      data: products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching products',
      error: error.message
    });
  }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('merchant', 'businessName badges stats')
      .populate('reviews');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Increment view count
    product.stats.totalViews += 1;
    await product.save();

    res.status(200).json({
      success: true,
      data: product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching product',
      error: error.message
    });
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Merchant)
exports.updateProduct = async (req, res) => {
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const merchant = await Merchant.findOne({ user: req.user._id });

    // Check ownership
    if (product.merchant.toString() !== merchant._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this product'
      });
    }

    product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating product',
      error: error.message
    });
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (Merchant)
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const merchant = await Merchant.findOne({ user: req.user._id });

    // Check ownership
    if (product.merchant.toString() !== merchant._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this product'
      });
    }

    // Delete images from Cloudinary
    if (product.images && product.images.length > 0) {
      const publicIds = product.images.map(img => img.public_id);
      await deleteMultipleImages(publicIds);
    }

    await product.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting product',
      error: error.message
    });
  }
};

// @desc    Get merchant's products
// @route   GET /api/products/merchant/my-products
// @access  Private (Merchant)
exports.getMerchantProducts = async (req, res) => {
  try {
    const merchant = await Merchant.findOne({ user: req.user._id });

    const products = await Product.find({ merchant: merchant._id }).sort('-createdAt');

    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching products',
      error: error.message
    });
  }
};
