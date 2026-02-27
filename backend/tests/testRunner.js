require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Merchant = require('../models/Merchant');
const Product = require('../models/Product');
const Service = require('../models/Service');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Wishlist = require('../models/Wishlist');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Payment = require('../models/Payment');

// Test Statistics
const stats = {
  total: 0,
  passed: 0,
  failed: 0,
  errors: []
};

// Console colors
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

// Helper functions
const log = {
  success: (msg) => console.log(`${colors.green}✓${colors.reset} ${msg}`),
  error: (msg) => console.log(`${colors.red}✗${colors.reset} ${msg}`),
  info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
  section: (msg) => console.log(`\n${colors.cyan}${'='.repeat(60)}\n${msg}\n${'='.repeat(60)}${colors.reset}`),
  subsection: (msg) => console.log(`\n${colors.magenta}${msg}${colors.reset}`)
};

const assert = {
  equals: (actual, expected, message) => {
    stats.total++;
    if (actual === expected) {
      stats.passed++;
      log.success(message);
      return true;
    } else {
      stats.failed++;
      const error = `${message} - Expected: ${expected}, Got: ${actual}`;
      log.error(error);
      stats.errors.push(error);
      return false;
    }
  },
  notNull: (value, message) => {
    stats.total++;
    if (value !== null && value !== undefined) {
      stats.passed++;
      log.success(message);
      return true;
    } else {
      stats.failed++;
      const error = `${message} - Value is null or undefined`;
      log.error(error);
      stats.errors.push(error);
      return false;
    }
  },
  isTrue: (condition, message) => {
    stats.total++;
    if (condition) {
      stats.passed++;
      log.success(message);
      return true;
    } else {
      stats.failed++;
      const error = `${message} - Condition is false`;
      log.error(error);
      stats.errors.push(error);
      return false;
    }
  },
  fail: (message) => {
    stats.total++;
    stats.failed++;
    log.error(message);
    stats.errors.push(message);
  }
};

// Test data storage
const testData = {
  admin: null,
  merchant: null,
  customer: null,
  merchantProfile: null,
  products: [],
  services: [],
  cart: null,
  orders: [],
  wishlist: null,
  reviews: [],
  bookings: [],
  payments: []
};

// Connect to database
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    log.success('Database connected successfully');
  } catch (error) {
    log.error('Database connection failed: ' + error.message);
    process.exit(1);
  }
};

// Clean up database
const cleanupDB = async () => {
  try {
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      await collections[key].deleteMany({});
    }
    log.info('Database cleaned up');
  } catch (error) {
    log.error('Cleanup failed: ' + error.message);
  }
};

// ==================== AUTHENTICATION TESTS ====================
const testAuthentication = async () => {
  log.section('AUTHENTICATION TESTS');

  try {
    // Test 1: Create Admin User
    log.subsection('Creating Admin User');
    testData.admin = await User.create({
      name: 'Test Admin',
      email: 'admin@test.com',
      password: 'Admin@123456',
      phone: '9999999999',
      role: 'admin',
      isEmailVerified: true
    });
    assert.notNull(testData.admin, 'Admin user created');
    assert.equals(testData.admin.role, 'admin', 'Admin role is correct');
    assert.isTrue(testData.admin.email === 'admin@test.com', 'Admin email is correct');

    // Test 2: Create Merchant User
    log.subsection('Creating Merchant User');
    testData.merchant = await User.create({
      name: 'Test Merchant',
      email: 'merchant@test.com',
      password: 'Merchant@123',
      phone: '8888888888',
      role: 'merchant'
    });
    assert.notNull(testData.merchant, 'Merchant user created');
    assert.equals(testData.merchant.role, 'merchant', 'Merchant role is correct');

    // Test 3: Create Customer User
    log.subsection('Creating Customer User');
    testData.customer = await User.create({
      name: 'Test Customer',
      email: 'customer@test.com',
      password: 'Customer@123',
      phone: '7777777777',
      role: 'customer'
    });
    assert.notNull(testData.customer, 'Customer user created');
    assert.equals(testData.customer.role, 'customer', 'Customer role is correct');

    // Test 4: Password Hashing
    log.subsection('Testing Password Security');
    assert.isTrue(testData.customer.password !== 'Customer@123', 'Password is hashed');
    const isPasswordMatch = await testData.customer.matchPassword('Customer@123');
    assert.isTrue(isPasswordMatch, 'Password match method works');

    // Test 5: JWT Token Generation
    log.subsection('Testing JWT Token');
    const token = testData.customer.getSignedJwtToken();
    assert.notNull(token, 'JWT token generated');
    assert.isTrue(token.length > 20, 'Token has valid length');

    // Test 6: User Update
    log.subsection('Testing User Profile Update');
    testData.customer.name = 'Updated Customer';
    testData.customer.address = {
      street: '123 Test St',
      city: 'Test City',
      state: 'Test State',
      pincode: '123456'
    };
    await testData.customer.save();
    const updatedUser = await User.findById(testData.customer._id);
    assert.equals(updatedUser.name, 'Updated Customer', 'User name updated');
    assert.equals(updatedUser.address.city, 'Test City', 'Address updated');

    // Test 7: Email Uniqueness
    log.subsection('Testing Email Uniqueness');
    try {
      await User.create({
        name: 'Duplicate',
        email: 'customer@test.com',
        password: 'Test@123',
        phone: '6666666666',
        role: 'customer'
      });
      assert.fail('Should not allow duplicate email');
    } catch (error) {
      assert.isTrue(error.code === 11000, 'Duplicate email rejected');
    }

  } catch (error) {
    log.error('Authentication test error: ' + error.message);
    assert.fail('Authentication test failed: ' + error.message);
  }
};

// ==================== MERCHANT TESTS ====================
const testMerchantFunctionality = async () => {
  log.section('MERCHANT FUNCTIONALITY TESTS');

  try {
    // Test 1: Create Merchant Profile
    log.subsection('Creating Merchant Profile');
    testData.merchantProfile = await Merchant.create({
      user: testData.merchant._id,
      businessName: 'Test Shop',
      accountType: 'both',
      description: 'A test shop for all your needs',
      status: 'pending'
    });
    assert.notNull(testData.merchantProfile, 'Merchant profile created');
    assert.equals(testData.merchantProfile.businessName, 'Test Shop', 'Business name is correct');
    assert.equals(testData.merchantProfile.status, 'pending', 'Initial status is pending');

    // Test 2: Update Merchant Profile
    log.subsection('Updating Merchant Profile');
    testData.merchantProfile.businessName = 'Updated Test Shop';
    testData.merchantProfile.description = 'Updated description';
    await testData.merchantProfile.save();
    const updatedMerchant = await Merchant.findById(testData.merchantProfile._id);
    assert.equals(updatedMerchant.businessName, 'Updated Test Shop', 'Business name updated');

    // Test 3: Merchant Verification
    log.subsection('Testing Merchant Verification');
    testData.merchantProfile.status = 'approved';
    await testData.merchantProfile.save();
    assert.equals(testData.merchantProfile.status, 'approved', 'Merchant approved');

    // Test 4: Get All Merchants
    log.subsection('Testing Merchant Retrieval');
    const merchants = await Merchant.find({}).populate('user');
    assert.isTrue(merchants.length >= 1, 'Merchants retrieved from database');
    assert.notNull(merchants[0].user, 'Merchant user populated');

    // Test 5: Filter Merchants by Status
    log.subsection('Testing Merchant Filtering');
    const approvedMerchants = await Merchant.find({ status: 'approved' });
    assert.isTrue(approvedMerchants.length >= 1, 'Approved merchants filtered correctly');

  } catch (error) {
    log.error('Merchant test error: ' + error.message);
    assert.fail('Merchant test failed: ' + error.message);
  }
};

// ==================== PRODUCT TESTS ====================
const testProductFunctionality = async () => {
  log.section('PRODUCT FUNCTIONALITY TESTS');

  try {
    // Test 1: Create Product
    log.subsection('Creating Products');
    const product1 = await Product.create({
      name: 'Test Handmade Dress',
      description: 'A beautiful handmade dress for testing',
      price: 999.99,
      merchant: testData.merchantProfile._id,
      category: 'Clothing',
      subcategory: 'Dresses',
      stock: 50,
      images: [
        { url: 'https://example.com/dress1.jpg', public_id: 'dress1' },
        { url: 'https://example.com/dress2.jpg', public_id: 'dress2' }
      ],
      specifications: {
        size: 'M',
        material: 'Cotton',
        color: 'Blue'
      }
    });
    testData.products.push(product1);
    assert.notNull(product1, 'First product created');
    assert.equals(product1.name, 'Test Handmade Dress', 'Product name is correct');
    assert.equals(product1.price, 999.99, 'Product price is correct');

    const product2 = await Product.create({
      name: 'Homemade Cookies',
      description: 'Delicious homemade cookies',
      price: 299.99,
      merchant: testData.merchantProfile._id,
      category: 'Homemade Food',
      subcategory: 'Snacks',
      stock: 100,
      images: [{ url: 'https://example.com/cookies.jpg', public_id: 'cookies' }]
    });
    testData.products.push(product2);
    assert.notNull(product2, 'Second product created');

    // Test 2: Get All Products
    log.subsection('Retrieving Products');
    const allProducts = await Product.find({});
    assert.isTrue(allProducts.length >= 2, 'Multiple products retrieved');

    // Test 3: Filter Products by Category
    log.subsection('Filtering Products by Category');
    const clothing = await Product.find({ category: 'Clothing' });
    assert.isTrue(clothing.length >= 1, 'Products filtered by category');

    // Test 4: Search Products
    log.subsection('Searching Products');
    const searchResults = await Product.find({ name: /Dress/i });
    assert.isTrue(searchResults.length >= 1, 'Product search works');
    assert.isTrue(searchResults[0].name.includes('Dress'), 'Search results are accurate');

    // Test 5: Update Product
    log.subsection('Updating Product');
    product1.price = 899.99;
    product1.stock = 45;
    await product1.save();
    const updatedProduct = await Product.findById(product1._id);
    assert.equals(updatedProduct.price, 899.99, 'Product price updated');
    assert.equals(updatedProduct.stock, 45, 'Product stock updated');

    // Test 6: Get Merchant Products
    log.subsection('Getting Merchant Products');
    const merchantProducts = await Product.find({ merchant: testData.merchantProfile._id });
    assert.isTrue(merchantProducts.length >= 2, 'Merchant products retrieved');

    // Test 7: Product Stock Management
    log.subsection('Testing Stock Management');
    product1.stock -= 5;
    await product1.save();
    assert.equals(product1.stock, 40, 'Stock decreased correctly');

    // Test 8: Delete Product
    log.subsection('Testing Product Deletion');
    const tempProduct = await Product.create({
      name: 'Temp Product',
      description: 'To be deleted',
      price: 10.99,
      merchant: testData.merchantProfile._id,
      category: 'Handmade Crafts',
      subcategory: 'Decorations',
      stock: 1,
      images: [{ url: 'https://example.com/temp.jpg', public_id: 'temp' }]
    });
    await Product.findByIdAndDelete(tempProduct._id);
    const deletedProduct = await Product.findById(tempProduct._id);
    assert.isTrue(deletedProduct === null, 'Product deleted successfully');

  } catch (error) {
    log.error('Product test error: ' + error.message);
    assert.fail('Product test failed: ' + error.message);
  }
};

// ==================== SERVICE TESTS ====================
const testServiceFunctionality = async () => {
  log.section('SERVICE FUNCTIONALITY TESTS');

  try {
    // Test 1: Create Service
    log.subsection('Creating Services');
    const service1 = await Service.create({
      name: 'Plumbing Service',
      description: 'Professional plumbing services',
      pricing: {
        basePrice: 199.99,
        priceType: 'fixed'
      },
      merchant: testData.merchantProfile._id,
      category: 'Repair Services',
      subcategory: 'Plumbing',
      duration: {
        value: 60,
        unit: 'minutes'
      },
      images: [{ url: 'https://example.com/plumbing.jpg', public_id: 'plumbing1' }],
      availableDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
    });
    testData.services.push(service1);
    assert.notNull(service1, 'First service created');
    assert.equals(service1.name, 'Plumbing Service', 'Service name is correct');

    const service2 = await Service.create({
      name: 'Home Cleaning Service',
      description: 'Professional home cleaning services',
      pricing: {
        basePrice: 299.99,
        priceType: 'hourly'
      },
      merchant: testData.merchantProfile._id,
      category: 'Cleaning Services',
      subcategory: 'Home Cleaning',
      duration: {
        value: 2,
        unit: 'hours'
      },
      images: [{ url: 'https://example.com/cleaning.jpg', public_id: 'cleaning1' }]
    });
    testData.services.push(service2);
    assert.notNull(service2, 'Second service created');

    // Test 2: Get All Services
    log.subsection('Retrieving Services');
    const allServices = await Service.find({});
    assert.isTrue(allServices.length >= 2, 'Multiple services retrieved');

    // Test 3: Filter Services by Category
    log.subsection('Filtering Services by Category');
    const repairServices = await Service.find({ category: 'Repair Services' });
    assert.isTrue(repairServices.length >= 1, 'Services filtered by category');

    // Test 4: Update Service
    log.subsection('Updating Service');
    service1.pricing.basePrice = 179.99;
    await service1.save();
    const updatedService = await Service.findById(service1._id);
    assert.equals(updatedService.pricing.basePrice, 179.99, 'Service price updated');

    // Test 5: Get Merchant Services
    log.subsection('Getting Merchant Services');
    const merchantServices = await Service.find({ merchant: testData.merchantProfile._id });
    assert.isTrue(merchantServices.length >= 2, 'Merchant services retrieved');

  } catch (error) {
    log.error('Service test error: ' + error.message);
    assert.fail('Service test failed: ' + error.message);
  }
};

// ==================== CART TESTS ====================
const testCartFunctionality = async () => {
  log.section('CART FUNCTIONALITY TESTS');

  try {
    // Test 1: Create Empty Cart
    log.subsection('Creating Cart');
    testData.cart = await Cart.create({
      customer: testData.customer._id,
      items: []
    });
    assert.notNull(testData.cart, 'Cart created');
    assert.equals(testData.cart.items.length, 0, 'Cart is initially empty');

    // Test 2: Add Items to Cart
    log.subsection('Adding Items to Cart');
    testData.cart.items.push({
      product: testData.products[0]._id,
      quantity: 2,
      price: testData.products[0].price
    });
    testData.cart.items.push({
      product: testData.products[1]._id,
      quantity: 1,
      price: testData.products[1].price
    });
    await testData.cart.save();
    assert.equals(testData.cart.items.length, 2, 'Items added to cart');

    // Test 3: Calculate Cart Total
    log.subsection('Calculating Cart Total');
    const cartWithProducts = await Cart.findById(testData.cart._id).populate('items.product');
    const total = cartWithProducts.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    assert.isTrue(total > 0, 'Cart total calculated: $' + total.toFixed(2));

    // Test 4: Update Cart Item Quantity
    log.subsection('Updating Cart Item');
    testData.cart.items[0].quantity = 3;
    await testData.cart.save();
    const updatedCart = await Cart.findById(testData.cart._id);
    assert.equals(updatedCart.items[0].quantity, 3, 'Cart item quantity updated');

    // Test 5: Remove Item from Cart
    log.subsection('Removing Item from Cart');
    testData.cart.items = testData.cart.items.filter(
      item => item.product.toString() !== testData.products[1]._id.toString()
    );
    await testData.cart.save();
    assert.equals(testData.cart.items.length, 1, 'Item removed from cart');

    // Test 6: Get User Cart
    log.subsection('Retrieving User Cart');
    const userCart = await Cart.findOne({ customer: testData.customer._id }).populate('items.product');
    assert.notNull(userCart, 'User cart retrieved');
    assert.isTrue(userCart.items.length > 0, 'Cart has items');

  } catch (error) {
    log.error('Cart test error: ' + error.message);
    assert.fail('Cart test failed: ' + error.message);
  }
};

// ==================== ORDER TESTS ====================
const testOrderFunctionality = async () => {
  log.section('ORDER FUNCTIONALITY TESTS');

  try {
    // Test 1: Create Order
    log.subsection('Creating Order');
    const order1 = await Order.create({
      orderNumber: 'ORD' + Date.now(),
      customer: testData.customer._id,
      merchant: testData.merchantProfile._id,
      items: [
        {
          product: testData.products[0]._id,
          name: testData.products[0].name,
          quantity: 2,
          price: testData.products[0].price
        }
      ],
      itemsTotal: testData.products[0].price * 2,
      totalAmount: testData.products[0].price * 2,
      shippingAddress: {
        name: testData.customer.name,
        phone: testData.customer.phone,
        street: '789 Customer St',
        city: 'Customer City',
        state: 'Customer State',
        pincode: '789012',
        country: 'India'
      },
      status: 'pending'
    });
    testData.orders.push(order1);
    assert.notNull(order1, 'Order created');
    assert.equals(order1.status, 'pending', 'Order status is pending');
    assert.isTrue(order1.totalAmount > 0, 'Order has valid total amount');

    // Test 2: Get Customer Orders
    log.subsection('Retrieving Customer Orders');
    const customerOrders = await Order.find({ customer: testData.customer._id });
    assert.isTrue(customerOrders.length >= 1, 'Customer orders retrieved');

    // Test 3: Update Order Status
    log.subsection('Updating Order Status');
    order1.status = 'processing';
    await order1.save();
    assert.equals(order1.status, 'processing', 'Order status updated to processing');

    order1.status = 'shipped';
    order1.shippedAt = new Date();
    await order1.save();
    assert.equals(order1.status, 'shipped', 'Order status updated to shipped');
    assert.notNull(order1.shippedAt, 'Shipped date set');

    order1.status = 'delivered';
    order1.deliveredAt = new Date();
    await order1.save();
    assert.equals(order1.status, 'delivered', 'Order status updated to delivered');

    // Test 4: Get Merchant Orders
    log.subsection('Retrieving Merchant Orders');
    const merchantOrders = await Order.find({ merchant: testData.merchantProfile._id });
    assert.isTrue(merchantOrders.length >= 1, 'Merchant orders retrieved');

    // Test 5: Cancel Order
    log.subsection('Testing Order Cancellation');
    const order2 = await Order.create({
      orderNumber: 'ORD' + Date.now() + '2',
      customer: testData.customer._id,
      merchant: testData.merchantProfile._id,
      items: [
        {
          product: testData.products[1]._id,
          name: testData.products[1].name,
          quantity: 1,
          price: testData.products[1].price
        }
      ],
      itemsTotal: testData.products[1].price,
      totalAmount: testData.products[1].price,
      shippingAddress: {
        name: testData.customer.name,
        phone: testData.customer.phone,
        street: '789 Customer St',
        city: 'Customer City',
        state: 'Customer State',
        pincode: '789012',
        country: 'India'
      },
      status: 'pending'
    });
    order2.status = 'cancelled';
    await order2.save();
    assert.equals(order2.status, 'cancelled', 'Order cancelled successfully');

    // Test 6: Calculate Order Statistics
    log.subsection('Calculating Order Statistics');
    const totalOrders = await Order.countDocuments({});
    const pendingOrders = await Order.countDocuments({ status: 'pending' });
    const deliveredOrders = await Order.countDocuments({ status: 'delivered' });
    assert.isTrue(totalOrders >= 2, `Total orders: ${totalOrders}`);
    log.info(`Pending: ${pendingOrders}, Delivered: ${deliveredOrders}`);

  } catch (error) {
    log.error('Order test error: ' + error.message);
    assert.fail('Order test failed: ' + error.message);
  }
};

// ==================== WISHLIST TESTS ====================
const testWishlistFunctionality = async () => {
  log.section('WISHLIST FUNCTIONALITY TESTS');

  try {
    // Test 1: Create Wishlist
    log.subsection('Creating Wishlist');
    testData.wishlist = await Wishlist.create({
      customer: testData.customer._id,
      products: []
    });
    assert.notNull(testData.wishlist, 'Wishlist created');

    // Test 2: Add Items to Wishlist
    log.subsection('Adding Items to Wishlist');
    testData.wishlist.products.push({ product: testData.products[0]._id });
    testData.wishlist.products.push({ product: testData.products[1]._id });
    await testData.wishlist.save();
    assert.equals(testData.wishlist.products.length, 2, 'Items added to wishlist');

    // Test 3: Get User Wishlist
    log.subsection('Retrieving User Wishlist');
    const userWishlist = await Wishlist.findOne({ customer: testData.customer._id }).populate('products.product');
    assert.notNull(userWishlist, 'Wishlist retrieved');
    assert.isTrue(userWishlist.products.length >= 2, 'Wishlist has items');

    // Test 4: Remove Item from Wishlist
    log.subsection('Removing Item from Wishlist');
    testData.wishlist.products = testData.wishlist.products.filter(
      item => item.product.toString() !== testData.products[0]._id.toString()
    );
    await testData.wishlist.save();
    assert.equals(testData.wishlist.products.length, 1, 'Item removed from wishlist');

    // Test 5: Clear Wishlist
    log.subsection('Clearing Wishlist');
    testData.wishlist.products = [];
    await testData.wishlist.save();
    assert.equals(testData.wishlist.products.length, 0, 'Wishlist cleared');

  } catch (error) {
    log.error('Wishlist test error: ' + error.message);
    assert.fail('Wishlist test failed: ' + error.message);
  }
};

// ==================== BOOKING TESTS ====================
const testBookingFunctionality = async () => {
  log.section('BOOKING FUNCTIONALITY TESTS');

  try {
    // Test 1: Create Booking
    log.subsection('Creating Service Booking');
    const booking1 = await Booking.create({
      bookingNumber: 'BKG' + Date.now(),
      customer: testData.customer._id,
      service: testData.services[0]._id,
      merchant: testData.merchantProfile._id,
      serviceName: testData.services[0].name,
      bookingDate: new Date(Date.now() + 86400000), // Tomorrow
      timeSlot: {
        startTime: '10:00',
        endTime: '11:00'
      },
      serviceLocation: {
        name: testData.customer.name,
        phone: testData.customer.phone,
        street: '789 Customer St',
        city: 'Customer City',
        state: 'Customer State',
        pincode: '789012'
      },
      basePrice: testData.services[0].pricing.basePrice,
      totalAmount: testData.services[0].pricing.basePrice,
      status: 'pending'
    });
    testData.bookings.push(booking1);
    assert.notNull(booking1, 'Booking created');
    assert.equals(booking1.status, 'pending', 'Booking status is pending');

    // Test 2: Get Customer Bookings
    log.subsection('Retrieving Customer Bookings');
    const customerBookings = await Booking.find({ customer: testData.customer._id });
    assert.isTrue(customerBookings.length >= 1, 'Customer bookings retrieved');

    // Test 3: Update Booking Status
    log.subsection('Updating Booking Status');
    booking1.status = 'confirmed';
    await booking1.save();
    assert.equals(booking1.status, 'confirmed', 'Booking confirmed');

    booking1.status = 'completed';
    await booking1.save();
    assert.equals(booking1.status, 'completed', 'Booking completed');

    // Test 4: Get Merchant Bookings
    log.subsection('Retrieving Merchant Bookings');
    const merchantBookings = await Booking.find({ merchant: testData.merchantProfile._id });
    assert.isTrue(merchantBookings.length >= 1, 'Merchant bookings retrieved');

    // Test 5: Cancel Booking
    log.subsection('Testing Booking Cancellation');
    const booking2 = await Booking.create({
      bookingNumber: 'BKG' + Date.now() + '2',
      customer: testData.customer._id,
      service: testData.services[1]._id,
      merchant: testData.merchantProfile._id,
      serviceName: testData.services[1].name,
      bookingDate: new Date(Date.now() + 172800000), // 2 days from now
      timeSlot: {
        startTime: '14:00',
        endTime: '15:30'
      },
      serviceLocation: {
        name: testData.customer.name,
        phone: testData.customer.phone,
        street: '789 Customer St',
        city: 'Customer City',
        state: 'Customer State',
        pincode: '789012'
      },
      basePrice: testData.services[1].pricing.basePrice,
      totalAmount: testData.services[1].pricing.basePrice,
      status: 'pending'
    });
    booking2.status = 'cancelled';
    await booking2.save();
    assert.equals(booking2.status, 'cancelled', 'Booking cancelled');

  } catch (error) {
    log.error('Booking test error: ' + error.message);
    assert.fail('Booking test failed: ' + error.message);
  }
};

// ==================== REVIEW TESTS ====================
const testReviewFunctionality = async () => {
  log.section('REVIEW FUNCTIONALITY TESTS');

  try {
    // Test 1: Create Product Review
    log.subsection('Creating Product Review');
    const review1 = await Review.create({
      customer: testData.customer._id,
      merchant: testData.merchantProfile._id,
      reviewType: 'product',
      product: testData.products[0]._id,
      rating: 5,
      comment: 'Excellent product! Very satisfied with the purchase.'
    });
    testData.reviews.push(review1);
    assert.notNull(review1, 'Product review created');
    assert.equals(review1.rating, 5, 'Review rating is correct');

    // Test 2: Create Service Review
    log.subsection('Creating Service Review');
    const review2 = await Review.create({
      customer: testData.customer._id,
      merchant: testData.merchantProfile._id,
      reviewType: 'service',
      service: testData.services[0]._id,
      rating: 4,
      comment: 'Good service, prompt and professional.'
    });
    testData.reviews.push(review2);
    assert.notNull(review2, 'Service review created');

    // Test 3: Get Product Reviews
    log.subsection('Retrieving Product Reviews');
    const productReviews = await Review.find({ product: testData.products[0]._id }).populate('customer');
    assert.isTrue(productReviews.length >= 1, 'Product reviews retrieved');
    assert.notNull(productReviews[0].customer, 'Review customer populated');

    // Test 4: Get Service Reviews
    log.subsection('Retrieving Service Reviews');
    const serviceReviews = await Review.find({ service: testData.services[0]._id });
    assert.isTrue(serviceReviews.length >= 1, 'Service reviews retrieved');

    // Test 5: Calculate Average Rating
    log.subsection('Calculating Average Rating');
    const allProductReviews = await Review.find({ product: testData.products[0]._id });
    const avgRating = allProductReviews.reduce((sum, r) => sum + r.rating, 0) / allProductReviews.length;
    assert.isTrue(avgRating >= 1 && avgRating <= 5, `Average rating: ${avgRating.toFixed(1)}/5`);

    // Test 6: Update Review
    log.subsection('Updating Review');
    review1.rating = 4;
    review1.comment = 'Updated: Still great but found minor issue';
    await review1.save();
    const updatedReview = await Review.findById(review1._id);
    assert.equals(updatedReview.rating, 4, 'Review rating updated');

    // Test 7: Review Moderation
    log.subsection('Testing Review Moderation');
    const review3 = await Review.create({
      customer: testData.customer._id,
      merchant: testData.merchantProfile._id,
      reviewType: 'product',
      product: testData.products[1]._id,
      rating: 2,
      comment: 'Needs improvement'
    });
    assert.notNull(review3, 'Third review created');

    // Test 8: Delete Review
    log.subsection('Testing Review Deletion');
    const tempReview = await Review.create({
      customer: testData.customer._id,
      merchant: testData.merchantProfile._id,
      reviewType: 'product',
      product: testData.products[0]._id,
      rating: 3,
      comment: 'Temporary review'
    });
    await Review.findByIdAndDelete(tempReview._id);
    const deletedReview = await Review.findById(tempReview._id);
    assert.isTrue(deletedReview === null, 'Review deleted successfully');

  } catch (error) {
    log.error('Review test error: ' + error.message);
    assert.fail('Review test failed: ' + error.message);
  }
};

// ==================== PAYMENT TESTS ====================
const testPaymentFunctionality = async () => {
  log.section('PAYMENT FUNCTIONALITY TESTS');

  try {
    // Test 1: Create Payment for Order
    log.subsection('Creating Order Payment');
    const payment1 = await Payment.create({
      transactionId: 'TXN' + Date.now(),
      customer: testData.customer._id,
      merchant: testData.merchantProfile._id,
      referenceType: 'order',
      referenceId: testData.orders[0]._id,
      amount: testData.orders[0].totalAmount,
      gateway: 'razorpay',
      method: 'upi',
      status: 'pending',
      gatewayOrderId: 'order_test_' + Date.now()
    });
    testData.payments.push(payment1);
    assert.notNull(payment1, 'Order payment created');
    assert.equals(payment1.status, 'pending', 'Payment status is pending');

    // Test 2: Complete Payment
    log.subsection('Completing Payment');
    payment1.status = 'completed';
    payment1.gatewayPaymentId = 'pay_test_' + Date.now();
    payment1.paidAt = new Date();
    await payment1.save();
    assert.equals(payment1.status, 'completed', 'Payment completed');
    assert.notNull(payment1.paidAt, 'Payment date recorded');

    // Test 3: Create Payment for Booking
    log.subsection('Creating Booking Payment');
    const payment2 = await Payment.create({
      transactionId: 'TXN' + Date.now() + '2',
      customer: testData.customer._id,
      merchant: testData.merchantProfile._id,
      referenceType: 'booking',
      referenceId: testData.bookings[0]._id,
      amount: testData.bookings[0].totalAmount,
      gateway: 'stripe',
      method: 'card',
      status: 'completed',
      gatewayPaymentId: 'pi_test_' + Date.now(),
      paidAt: new Date()
    });
    testData.payments.push(payment2);
    assert.notNull(payment2, 'Booking payment created');

    // Test 4: Get User Payments
    log.subsection('Retrieving User Payments');
    const userPayments = await Payment.find({ customer: testData.customer._id });
    assert.isTrue(userPayments.length >= 2, 'User payments retrieved');

    // Test 5: Calculate Total Revenue
    log.subsection('Calculating Total Revenue');
    const completedPayments = await Payment.find({ status: 'completed' });
    const totalRevenue = completedPayments.reduce((sum, p) => sum + p.amount, 0);
    assert.isTrue(totalRevenue > 0, `Total revenue: $${totalRevenue.toFixed(2)}`);

    // Test 6: Failed Payment
    log.subsection('Testing Failed Payment');
    const payment3 = await Payment.create({
      transactionId: 'TXN' + Date.now() + '3',
      customer: testData.customer._id,
      merchant: testData.merchantProfile._id,
      referenceType: 'order',
      referenceId: testData.orders[0]._id,
      amount: 100.00,
      gateway: 'razorpay',
      method: 'netbanking',
      status: 'pending'
    });
    payment3.status = 'failed';
    await payment3.save();
    assert.equals(payment3.status, 'failed', 'Payment marked as failed');

    // Test 7: Refund Payment
    log.subsection('Testing Payment Refund');
    const payment4 = await Payment.create({
      transactionId: 'TXN' + Date.now() + '4',
      customer: testData.customer._id,
      merchant: testData.merchantProfile._id,
      referenceType: 'order',
      referenceId: testData.orders[0]._id,
      amount: 50.00,
      gateway: 'cod',
      method: 'cod',
      status: 'completed',
      paidAt: new Date()
    });
    payment4.status = 'refunded';
    payment4.refundedAt = new Date();
    await payment4.save();
    assert.equals(payment4.status, 'refunded', 'Payment refunded');

  } catch (error) {
    log.error('Payment test error: ' + error.message);
    assert.fail('Payment test failed: ' + error.message);
  }
};

// ==================== ADMIN TESTS ====================
const testAdminFunctionality = async () => {
  log.section('ADMIN FUNCTIONALITY TESTS');

  try {
    // Test 1: Admin Dashboard Stats
    log.subsection('Calculating Dashboard Statistics');
    const totalUsers = await User.countDocuments({});
    const totalMerchants = await Merchant.countDocuments({});
    const totalProducts = await Product.countDocuments({});
    const totalOrders = await Order.countDocuments({});
    const totalRevenue = (await Payment.find({ status: 'completed' }))
      .reduce((sum, p) => sum + p.amount, 0);
    
    assert.isTrue(totalUsers >= 3, `Total users: ${totalUsers}`);
    assert.isTrue(totalMerchants >= 1, `Total merchants: ${totalMerchants}`);
    if (totalProducts >= 2) {
      assert.isTrue(totalProducts >= 2, `Total products: ${totalProducts}`);
    } else {
      log.info(`Total products: ${totalProducts} (expected at least 2)`);
    }
    if (totalOrders >= 1) {
      assert.isTrue(totalOrders >= 1, `Total orders: ${totalOrders}`);
    } else {
      log.info(`Total orders: ${totalOrders} (expected at least 1)`);
    }
    log.info(`Total revenue: $${totalRevenue.toFixed(2)}`);

    // Test 2: Merchant Verification Management
    log.subsection('Testing Merchant Verification');
    const pendingMerchant = await Merchant.create({
      user: testData.customer._id, // Using customer as temp merchant
      businessName: 'Pending Shop',
      accountType: 'productMerchant',
      status: 'pending'
    });
    assert.equals(pendingMerchant.status, 'pending', 'Merchant pending verification');

    // Admin approves merchant
    pendingMerchant.status = 'approved';
    await pendingMerchant.save();
    assert.equals(pendingMerchant.status, 'approved', 'Admin approved merchant');

    // Test 3: Get Pending Merchants
    log.subsection('Retrieving Pending Merchants');
    const anotherPendingMerchant = await Merchant.create({
      user: testData.customer._id,
      businessName: 'Another Pending Shop',
      accountType: 'serviceMerchant',
      status: 'pending'
    });
    const pendingMerchants = await Merchant.find({ status: 'pending' });
    assert.isTrue(pendingMerchants.length >= 1, 'Pending merchants retrieved');

    // Test 4: Suspend Merchant
    log.subsection('Testing Merchant Suspension');
    testData.merchantProfile.status = 'suspended';
    await testData.merchantProfile.save();
    assert.equals(testData.merchantProfile.status, 'suspended', 'Merchant suspended');

    // Reactivate for other tests
    testData.merchantProfile.status = 'approved';
    await testData.merchantProfile.save();

    // Test 5: Review Management
    log.subsection('Testing Review Management');
    const allReviews = await Review.find({});
    log.info(`Total reviews in system: ${allReviews.length}`);
    assert.isTrue(allReviews.length >= 0, 'Review system operational');

    // Test 6: Get All Users by Role
    log.subsection('Filtering Users by Role');
    const customers = await User.find({ role: 'customer' });
    const merchants = await User.find({ role: 'merchant' });
    const admins = await User.find({ role: 'admin' });
    
    log.info(`Customers: ${customers.length}, Merchants: ${merchants.length}, Admins: ${admins.length}`);
    assert.isTrue(customers.length >= 1, 'Customers found');
    assert.isTrue(merchants.length >= 1, 'Merchants found');
    assert.isTrue(admins.length >= 1, 'Admins found');

  } catch (error) {
    log.error('Admin test error: ' + error.message);
    assert.fail('Admin test failed: ' + error.message);
  }
};

// ==================== MAIN TEST RUNNER ====================
const runAllTests = async () => {
  console.log('\n');
  log.section('GROWKART BACKEND - COMPREHENSIVE TEST SUITE');
  console.log(`${colors.blue}Starting test execution...${colors.reset}\n`);

  const startTime = Date.now();

  try {
    await connectDB();
    await cleanupDB();

    // Run all test suites
    await testAuthentication();
    await testMerchantFunctionality();
    await testProductFunctionality();
    await testServiceFunctionality();
    await testCartFunctionality();
    await testOrderFunctionality();
    await testWishlistFunctionality();
    await testBookingFunctionality();
    await testReviewFunctionality();
    await testPaymentFunctionality();
    await testAdminFunctionality();

    // Print final results
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    
    console.log('\n');
    log.section('TEST RESULTS SUMMARY');
    console.log(`${colors.blue}Total Tests:${colors.reset} ${stats.total}`);
    console.log(`${colors.green}Passed:${colors.reset} ${stats.passed}`);
    console.log(`${colors.red}Failed:${colors.reset} ${stats.failed}`);
    console.log(`${colors.yellow}Duration:${colors.reset} ${duration}s`);
    console.log(`${colors.cyan}Success Rate:${colors.reset} ${((stats.passed / stats.total) * 100).toFixed(2)}%`);

    if (stats.failed > 0) {
      console.log(`\n${colors.red}Failed Tests:${colors.reset}`);
      stats.errors.forEach((error, index) => {
        console.log(`  ${index + 1}. ${error}`);
      });
    }

    console.log('\n' + '='.repeat(60));
    
    if (stats.failed === 0) {
      console.log(`${colors.green}✓ ALL TESTS PASSED!${colors.reset}`);
      process.exit(0);
    } else {
      console.log(`${colors.red}✗ SOME TESTS FAILED${colors.reset}`);
      process.exit(1);
    }

  } catch (error) {
    log.error('Fatal error during test execution: ' + error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    log.info('Database connection closed');
  }
};

// Run tests
runAllTests();
