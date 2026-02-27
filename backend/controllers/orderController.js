const Order = require('../models/Order');
const Product = require('../models/Product');
const Merchant = require('../models/Merchant');
const Cart = require('../models/Cart');
const { sendEmail, emailTemplates } = require('../utils/email');

// @desc    Create order from cart
// @route   POST /api/orders
// @access  Private (Customer)
exports.createOrder = async (req, res) => {
  try {
    const { items, shippingAddress, paymentId } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No items in order'
      });
    }

    // Group items by merchant
    const merchantOrders = {};

    for (const item of items) {
      const product = await Product.findById(item.product).populate('merchant');

      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product ${item.product} not found`
        });
      }

      // Check stock
      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}`
        });
      }

      const merchantId = product.merchant._id.toString();

      if (!merchantOrders[merchantId]) {
        merchantOrders[merchantId] = {
          merchant: product.merchant._id,
          items: [],
          itemsTotal: 0
        };
      }

      merchantOrders[merchantId].items.push({
        product: product._id,
        name: product.name,
        price: product.finalPrice,
        quantity: item.quantity,
        image: product.images[0]?.url || ''
      });

      merchantOrders[merchantId].itemsTotal += product.finalPrice * item.quantity;

      // Update product stock
      product.stock -= item.quantity;
      product.stats.totalSales += item.quantity;
      await product.save();
    }

    // Create separate orders for each merchant
    const createdOrders = [];

    for (const merchantId in merchantOrders) {
      const orderData = merchantOrders[merchantId];

      const platformCommission = {
        percentage: Number(process.env.PLATFORM_COMMISSION) || 10,
        amount: (orderData.itemsTotal * (Number(process.env.PLATFORM_COMMISSION) || 10)) / 100
      };

      const order = await Order.create({
        customer: req.user._id,
        merchant: orderData.merchant,
        items: orderData.items,
        itemsTotal: orderData.itemsTotal,
        deliveryCharge: req.body.deliveryCharge || 0,
        tax: req.body.tax || 0,
        totalAmount: orderData.itemsTotal + (req.body.deliveryCharge || 0) + (req.body.tax || 0),
        platformCommission,
        shippingAddress,
        payment: paymentId,
        timeline: [{
          status: 'pending',
          message: 'Order placed successfully'
        }]
      });

      // Update merchant stats
      const merchant = await Merchant.findById(orderData.merchant);
      merchant.stats.totalOrders += 1;
      merchant.stats.totalRevenue += order.merchantEarning;
      await merchant.save();

      createdOrders.push(order);

      // Send email notification
      try {
        await sendEmail({
          email: req.user.email,
          subject: 'Order Placed Successfully',
          html: emailTemplates.orderPlaced(req.user.name, order.orderNumber, order.totalAmount)
        });
      } catch (error) {
        console.log('Error sending email:', error);
      }
    }

    // Clear cart
    await Cart.findOneAndUpdate(
      { customer: req.user._id },
      { items: [], totalItems: 0, subtotal: 0 }
    );

    res.status(201).json({
      success: true,
      message: 'Order(s) placed successfully',
      data: createdOrders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating order',
      error: error.message
    });
  }
};

// @desc    Get all orders for customer
// @route   GET /api/orders/my-orders
// @access  Private (Customer)
exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .populate('merchant', 'businessName')
      .populate('items.product', 'name')
      .sort('-createdAt');

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching orders',
      error: error.message
    });
  }
};

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate('merchant', 'businessName')
      .populate('items.product', 'name images')
      .populate('payment');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check authorization
    if (order.customer._id.toString() !== req.user._id.toString() && 
        req.user.role !== 'admin') {
      const merchant = await Merchant.findOne({ user: req.user._id });
      if (!merchant || order.merchant._id.toString() !== merchant._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to view this order'
        });
      }
    }

    res.status(200).json({
      success: true,
      data: order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching order',
      error: error.message
    });
  }
};

// @desc    Get merchant orders
// @route   GET /api/orders/merchant/all
// @access  Private (Merchant)
exports.getMerchantOrders = async (req, res) => {
  try {
    const merchant = await Merchant.findOne({ user: req.user._id });

    const orders = await Order.find({ merchant: merchant._id })
      .populate('customer', 'name email phone')
      .populate('items.product', 'name')
      .sort('-createdAt');

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching orders',
      error: error.message
    });
  }
};

// @desc    Update order status (Merchant)
// @route   PUT /api/orders/:id/status
// @access  Private (Merchant)
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status, message } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const merchant = await Merchant.findOne({ user: req.user._id });

    // Check authorization
    if (order.merchant.toString() !== merchant._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this order'
      });
    }

    order.status = status;
    order.timeline.push({
      status,
      message: message || `Order ${status}`
    });

    if (status === 'delivered') {
      order.deliveredAt = new Date();
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Order status updated successfully',
      data: order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating order status',
      error: error.message
    });
  }
};

// @desc    Cancel order
// @route   PUT /api/orders/:id/cancel
// @access  Private (Customer/Merchant)
exports.cancelOrder = async (req, res) => {
  try {
    const { reason } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order can be cancelled
    if (['delivered', 'cancelled'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Order cannot be cancelled as it is ${order.status}`
      });
    }

    order.status = 'cancelled';
    order.cancellationReason = reason;
    order.cancelledBy = req.user.role === 'merchant' ? 'merchant' : 'customer';
    order.cancelledAt = new Date();

    order.timeline.push({
      status: 'cancelled',
      message: `Order cancelled by ${order.cancelledBy}. Reason: ${reason}`
    });

    await order.save();

    // Restore product stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity, 'stats.totalSales': -item.quantity }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order cancelled successfully',
      data: order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error cancelling order',
      error: error.message
    });
  }
};
