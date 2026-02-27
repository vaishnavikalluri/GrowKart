const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  merchant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Merchant',
    required: true
  },
  name: {
    type: String,
    required: [true, 'Please provide a service name'],
    trim: true,
    maxlength: [100, 'Service name cannot be more than 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Please provide a service description'],
    maxlength: [2000, 'Description cannot be more than 2000 characters']
  },
  category: {
    type: String,
    required: [true, 'Please select a category'],
    enum: ['Repair Services', 'Beauty at Home', 'Cleaning Services', 'Health Caretaker']
  },
  subcategory: {
    type: String,
    required: true
  },
  pricing: {
    basePrice: {
      type: Number,
      required: [true, 'Please provide base price'],
      min: [0, 'Price cannot be negative']
    },
    priceType: {
      type: String,
      enum: ['fixed', 'hourly', 'perVisit'],
      default: 'fixed'
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
      max: [100, 'Discount cannot be more than 100%']
    },
    finalPrice: Number
  },
  duration: {
    value: {
      type: Number,
      required: true
    },
    unit: {
      type: String,
      enum: ['minutes', 'hours', 'days'],
      default: 'hours'
    }
  },
  images: [{
    url: {
      type: String,
      required: true
    },
    public_id: {
      type: String,
      required: true
    }
  }],
  
  // Service Availability
  availableDays: [{
    type: String,
    enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  }],
  
  availableSlots: [{
    startTime: String, // Format: "09:00"
    endTime: String,   // Format: "10:00"
    maxBookings: {
      type: Number,
      default: 1
    }
  }],
  
  serviceArea: {
    radius: {
      type: Number, // in kilometers
      default: 10
    },
    locations: [String] // List of areas/localities served
  },
  
  requirements: [String], // What customer needs to prepare
  inclusions: [String],   // What's included in service
  exclusions: [String],   // What's not included
  
  tags: [String],
  
  // Service Status
  isActive: {
    type: Boolean,
    default: true
  },
  
  // SEO
  slug: {
    type: String,
    unique: true
  },
  
  // Statistics
  stats: {
    totalBookings: {
      type: Number,
      default: 0
    },
    totalViews: {
      type: Number,
      default: 0
    },
    averageRating: {
      type: Number,
      default: 0
    },
    totalReviews: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Calculate final price before saving
serviceSchema.pre('save', function(next) {
  if (this.pricing.discount > 0) {
    this.pricing.finalPrice = this.pricing.basePrice - (this.pricing.basePrice * this.pricing.discount / 100);
  } else {
    this.pricing.finalPrice = this.pricing.basePrice;
  }
  
  // Generate slug
  if (!this.slug) {
    this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now();
  }
  
  next();
});

// Virtual populate reviews
serviceSchema.virtual('reviews', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'service',
  justOne: false
});

module.exports = mongoose.model('Service', serviceSchema);
