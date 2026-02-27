const mongoose = require('mongoose');

const merchantSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  businessName: {
    type: String,
    required: [true, 'Please provide a business name'],
    trim: true
  },
  accountType: {
    type: String,
    enum: ['productMerchant', 'serviceMerchant', 'both'],
    required: true
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  businessImage: {
    url: String,
    public_id: String
  },
  
  // Verification Documents
  verificationDocuments: {
    governmentId: {
      type: {
        type: String,
        enum: ['aadhaar', 'pan', 'drivingLicense', 'none'],
        default: 'none'
      },
      url: String,
      public_id: String,
      verified: {
        type: Boolean,
        default: false
      }
    }
  },
  
  // Bank Details
  bankDetails: {
    accountHolderName: String,
    accountNumber: String,
    ifscCode: String,
    bankName: String,
    verified: {
      type: Boolean,
      default: false
    }
  },
  
  // Social Proof Verification
  socialProof: {
    instagram: {
      url: String,
      verified: {
        type: Boolean,
        default: false
      }
    },
    whatsapp: {
      number: String,
      verified: {
        type: Boolean,
        default: false
      }
    },
    facebook: {
      url: String,
      verified: {
        type: Boolean,
        default: false
      }
    },
    googleBusiness: {
      url: String,
      verified: {
        type: Boolean,
        default: false
      }
    }
  },
  
  // Status
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'suspended'],
    default: 'pending'
  },
  
  // Trust Badges
  badges: {
    verified: {
      type: Boolean,
      default: false
    },
    socialVerified: {
      type: Boolean,
      default: false
    },
    trusted: {
      type: Boolean,
      default: false
    }
  },
  
  // Statistics
  stats: {
    totalOrders: {
      type: Number,
      default: 0
    },
    totalBookings: {
      type: Number,
      default: 0
    },
    totalRevenue: {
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
  },
  
  // Operating Hours
  operatingHours: {
    monday: { open: String, close: String, closed: Boolean },
    tuesday: { open: String, close: String, closed: Boolean },
    wednesday: { open: String, close: String, closed: Boolean },
    thursday: { open: String, close: String, closed: Boolean },
    friday: { open: String, close: String, closed: Boolean },
    saturday: { open: String, close: String, closed: Boolean },
    sunday: { open: String, close: String, closed: Boolean }
  },
  
  // Admin Review Notes
  adminNotes: String,
  rejectionReason: String,
  
  approvedAt: Date,
  suspendedAt: Date
}, {
  timestamps: true
});

// Update trust badges
merchantSchema.methods.updateBadges = async function() {
  // Verified badge
  if (this.user.isPhoneVerified && 
      this.user.isEmailVerified && 
      this.verificationDocuments.governmentId.verified &&
      this.status === 'approved') {
    this.badges.verified = true;
  }
  
  // Social verified badge
  const socialCount = Object.values(this.socialProof).filter(s => s.verified).length;
  if (socialCount >= 2) {
    this.badges.socialVerified = true;
  }
  
  // Trusted badge
  if ((this.stats.totalOrders + this.stats.totalBookings) >= 20 && 
      this.stats.averageRating >= 4) {
    this.badges.trusted = true;
  }
  
  await this.save();
};

module.exports = mongoose.model('Merchant', merchantSchema);
