const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingNumber: {
    type: String,
    unique: true,
    required: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  merchant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Merchant',
    required: true
  },
  service: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service',
    required: true
  },
  
  // Service Details
  serviceName: String,
  serviceImage: String,
  
  // Booking Details
  bookingDate: {
    type: Date,
    required: true
  },
  timeSlot: {
    startTime: {
      type: String,
      required: true
    },
    endTime: {
      type: String,
      required: true
    }
  },
  
  // Pricing
  basePrice: {
    type: Number,
    required: true
  },
  tax: {
    type: Number,
    default: 0
  },
  discount: {
    type: Number,
    default: 0
  },
  totalAmount: {
    type: Number,
    required: true
  },
  platformCommission: {
    amount: Number,
    percentage: Number
  },
  merchantEarning: Number,
  
  // Location
  serviceLocation: {
    name: String,
    phone: String,
    street: String,
    city: String,
    state: String,
    pincode: String,
    landmark: String
  },
  
  // Booking Status
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'inProgress', 'completed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  
  // Timeline
  timeline: [{
    status: String,
    message: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Payment Reference
  payment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment'
  },
  
  // Service Completion
  startedAt: Date,
  completedAt: Date,
  
  // Cancellation
  cancellationReason: String,
  cancelledBy: {
    type: String,
    enum: ['customer', 'merchant', 'admin']
  },
  cancelledAt: Date,
  
  // Notes
  customerNotes: String,
  merchantNotes: String,
  
  // Review Status
  isReviewed: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Generate booking number
bookingSchema.pre('save', async function(next) {
  if (!this.bookingNumber) {
    const count = await mongoose.model('Booking').countDocuments();
    this.bookingNumber = 'BKG' + Date.now() + (count + 1).toString().padStart(4, '0');
  }  
  
  // Calculate merchant earning
  if (this.platformCommission && this.platformCommission.amount) {
    this.merchantEarning = this.totalAmount - this.platformCommission.amount;
  }
  
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);


