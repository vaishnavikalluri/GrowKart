const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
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
  
  // Review Target
  reviewType: {
    type: String,
    enum: ['product', 'service'],
    required: true
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  },
  service: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service'
  },
  
  // Order/Booking Reference
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking'
  },
  
  // Review Content
  rating: {
    type: Number,
    required: [true, 'Please provide a rating'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot be more than 5']
  },
  title: {
    type: String,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  comment: {
    type: String,
    required: [true, 'Please provide a comment'],
    maxlength: [1000, 'Comment cannot be more than 1000 characters']
  },
  images: [{
    url: String,
    public_id: String
  }],
  
  // Helpful Votes
  helpfulVotes: {
    type: Number,
    default: 0
  },
  votedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Verification
  isVerifiedPurchase: {
    type: Boolean,
    default: false
  },
  
  // Merchant Response
  merchantResponse: {
    comment: String,
    respondedAt: Date
  },
  
  // Moderation
  isApproved: {
    type: Boolean,
    default: true
  },
  isReported: {
    type: Boolean,
    default: false
  },
  reportReason: String
}, {
  timestamps: true
});

// Update product/service rating after review
reviewSchema.post('save', async function() {
  const Review = this.constructor;
  
  if (this.reviewType === 'product' && this.product) {
    const stats = await Review.aggregate([
      { $match: { product: this.product, isApproved: true } },
      {
        $group: {
          _id: '$product',
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 }
        }
      }
    ]);
    
    if (stats.length > 0) {
      const Product = mongoose.model('Product');
      await Product.findByIdAndUpdate(this.product, {
        'stats.averageRating': Math.round(stats[0].averageRating * 10) / 10,
        'stats.totalReviews': stats[0].totalReviews
      });
    }
  }
  
  if (this.reviewType === 'service' && this.service) {
    const stats = await Review.aggregate([
      { $match: { service: this.service, isApproved: true } },
      {
        $group: {
          _id: '$service',
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 }
        }
      }
    ]);
    
    if (stats.length > 0) {
      const Service = mongoose.model('Service');
      await Service.findByIdAndUpdate(this.service, {
        'stats.averageRating': Math.round(stats[0].averageRating * 10) / 10,
        'stats.totalReviews': stats[0].totalReviews
      });
    }
  }
  
  // Update merchant ratings
  const merchantStats = await Review.aggregate([
    { $match: { merchant: this.merchant, isApproved: true } },
    {
      $group: {
        _id: '$merchant',
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 }
      }
    }
  ]);
  
  if (merchantStats.length > 0) {
    const Merchant = mongoose.model('Merchant');
    await Merchant.findByIdAndUpdate(this.merchant, {
      'stats.averageRating': Math.round(merchantStats[0].averageRating * 10) / 10,
      'stats.totalReviews': merchantStats[0].totalReviews
    });
  }
});

module.exports = mongoose.model('Review', reviewSchema);
