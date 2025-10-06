const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const contactSchema = new mongoose.Schema({
  // Basic Information
  firstName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  lastName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  phone: {
    type: String,
    required: true,
    trim: true,
    match: [/^\+?[\d\s\-\(\)]+$/, 'Please provide a valid phone number']
  },
  profilePhoto: {
    type: String, // Path to uploaded photo
    default: null
  },

  // Professional Information
  company: {
    type: String,
    trim: true,
    maxlength: 100
  },
  jobTitle: {
    type: String,
    trim: true,
    maxlength: 100
  },
  website: {
    type: String,
    trim: true
  },

  // Personal Information
  birthday: {
    type: Date,
    default: null
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },

  // Social Media
  socialMedia: {
    facebook: String,
    twitter: String,
    linkedin: String,
    instagram: String,
    whatsapp: String
  },

  // Contact Management
  isFavorite: {
    type: Boolean,
    default: false
  },
  groups: [{
    type: String,
    enum: ['Family', 'Friends', 'Work', 'Business', 'Emergency', 'Acquaintances', 'VIP']
  }],
  tags: [String],

  // Notes and Communication
  notes: {
    type: String,
    maxlength: 2000
  },
  communicationHistory: [{
    type: {
      type: String,
      enum: ['call', 'email', 'message', 'meeting', 'note']
    },
    date: {
      type: Date,
      default: Date.now
    },
    notes: String,
    outcome: String
  }],

  // Spam and Security
  spamScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  isSpam: {
    type: Boolean,
    default: false
  },
  spamReports: [{
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: {
      type: String,
      enum: ['Fraud', 'Telemarketing', 'Spam', 'Harassment', 'Wrong Number']
    },
    date: {
      type: Date,
      default: Date.now
    }
  }],
  isVerified: {
    type: Boolean,
    default: false
  },
  isBlacklisted: {
    type: Boolean,
    default: false
  },

  // AI Insights
  aiInsights: {
    duplicateContacts: [{
      contactId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Contact'
      },
      similarityScore: Number
    }],
    suggestedFavorites: {
      type: Boolean,
      default: false
    },
    usageTrends: {
      lastContacted: Date,
      frequency: Number, // contacts per month
      engagementScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 50
      }
    }
  },

  // Relationship Mapping
  relationships: [{
    relatedContactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact'
    },
    relationshipType: {
      type: String,
      enum: ['Family', 'Friend', 'Colleague', 'Business Partner', 'Acquaintance']
    },
    strength: {
      type: Number,
      min: 1,
      max: 10,
      default: 5
    }
  }],

  // Emergency Contact
  isEmergencyContact: {
    type: Boolean,
    default: false
  },

  // Gamification
  badges: [{
    name: String,
    earnedDate: {
      type: Date,
      default: Date.now
    },
    description: String
  }],

  // Metadata
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastSeen: {
    type: Date,
    default: Date.now
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  },

  // Secure Sharing
  shareTokens: [{
    token: String,
    expiresAt: Date,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Voice Notes
  voiceNotes: [{
    filePath: String,
    duration: Number, // in seconds
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Contact Health Score
  healthScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 75
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full name
contactSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for age (if birthday is provided)
contactSchema.virtual('age').get(function() {
  if (!this.birthday) return null;
  const today = new Date();
  const birthDate = new Date(this.birthday);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
});

// Index for performance
contactSchema.index({ firstName: 1, lastName: 1 });
contactSchema.index({ email: 1 });
contactSchema.index({ phone: 1 });
contactSchema.index({ groups: 1 });
contactSchema.index({ isFavorite: 1 });
contactSchema.index({ isSpam: 1 });
contactSchema.index({ 'aiInsights.duplicateContacts': 1 });

// Pre-save middleware to update lastUpdated
contactSchema.pre('save', function(next) {
  this.lastUpdated = new Date();
  next();
});

// Static method to find upcoming birthdays
contactSchema.statics.findUpcomingBirthdays = function(days = 7) {
  const today = new Date();
  const futureDate = new Date(today.getTime() + (days * 24 * 60 * 60 * 1000));
  
  return this.find({
    birthday: {
      $exists: true,
      $ne: null,
      $gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
      $lt: new Date(futureDate.getFullYear(), futureDate.getMonth(), futureDate.getDate())
    },
    isActive: true
  }).sort({ birthday: 1 });
};

// Static method to find contacts by spam score
contactSchema.statics.findBySpamScore = function(minScore = 50) {
  return this.find({
    spamScore: { $gte: minScore },
    isActive: true
  }).sort({ spamScore: -1 });
};

// Static method to get analytics data
contactSchema.statics.getAnalytics = function() {
  return this.aggregate([
    {
      $match: { isActive: true }
    },
    {
      $group: {
        _id: null,
        totalContacts: { $sum: 1 },
        favoritesCount: { $sum: { $cond: ['$isFavorite', 1, 0] } },
        spamCount: { $sum: { $cond: ['$isSpam', 1, 0] } },
        emergencyContacts: { $sum: { $cond: ['$isEmergencyContact', 1, 0] } },
        verifiedContacts: { $sum: { $cond: ['$isVerified', 1, 0] } },
        avgHealthScore: { $avg: '$healthScore' },
        avgSpamScore: { $avg: '$spamScore' }
      }
    }
  ]);
};

// Static method for group distribution
contactSchema.statics.getGroupDistribution = function() {
  return this.aggregate([
    {
      $match: { isActive: true }
    },
    {
      $unwind: '$groups'
    },
    {
      $group: {
        _id: '$groups',
        count: { $sum: 1 }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);
};

// Static method for location distribution
contactSchema.statics.getLocationDistribution = function() {
  return this.aggregate([
    {
      $match: { 
        isActive: true,
        'address.city': { $exists: true, $ne: null }
      }
    },
    {
      $group: {
        _id: '$address.city',
        count: { $sum: 1 },
        state: { $first: '$address.state' }
      }
    },
    {
      $sort: { count: -1 }
    },
    {
      $limit: 20
    }
  ]);
};

module.exports = mongoose.model('Contact', contactSchema);