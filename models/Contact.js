const mongoose = require('mongoose');
const CryptoJS = require('crypto-js');

const contactSchema = new mongoose.Schema({
  // Basic Information
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    trim: true
  },
  displayName: {
    type: String,
    trim: true
  },
  
  // Contact Details (encrypted)
  phone: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  alternatePhone: String,
  alternateEmail: String,
  
  // Address
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    zipCode: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  
  // Profile
  profilePhoto: {
    type: String,
    default: '/images/default-avatar.png'
  },
  company: String,
  jobTitle: String,
  website: String,
  
  // Social Links
  socialLinks: {
    linkedin: String,
    twitter: String,
    facebook: String,
    instagram: String
  },
  
  // Organization
  tags: [{
    type: String,
    enum: ['Family', 'Work', 'Friends', 'Business', 'Emergency', 'VIP', 'Other']
  }],
  customTags: [String],
  isFavorite: {
    type: Boolean,
    default: false
  },
  
  // Birthday & Reminders
  birthday: Date,
  anniversary: Date,
  reminders: [{
    type: {
      type: String,
      enum: ['call', 'message', 'meeting', 'birthday', 'custom']
    },
    message: String,
    date: Date,
    repeat: {
      type: String,
      enum: ['none', 'daily', 'weekly', 'monthly', 'yearly'],
      default: 'none'
    },
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  
  // Truecaller-inspired Features
  isVerified: {
    type: Boolean,
    default: false
  },
  isBlacklisted: {
    type: Boolean,
    default: false
  },
  spamScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  spamReports: [{
    reportedBy: String,
    category: {
      type: String,
      enum: ['Fraud', 'Telemarketing', 'Scam', 'Harassment', 'Other']
    },
    comment: String,
    reportedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isPublic: {
    type: Boolean,
    default: false
  },
  
  // Notes & Engagement
  notes: [{
    content: String,
    hashtags: [String],
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  voiceNotes: [{
    filePath: String,
    duration: Number,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Analytics & AI
  healthScore: {
    type: Number,
    default: 50,
    min: 0,
    max: 100
  },
  lastContacted: Date,
  contactFrequency: {
    type: Number,
    default: 0
  },
  
  // Metadata
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  lastSeen: Date,
  source: {
    type: String,
    enum: ['manual', 'import', 'scan', 'enrichment'],
    default: 'manual'
  }
}, {
  timestamps: true
});

// Indexes for performance
contactSchema.index({ firstName: 1, lastName: 1 });
contactSchema.index({ phone: 1 });
contactSchema.index({ email: 1 });
contactSchema.index({ tags: 1 });
contactSchema.index({ isFavorite: 1 });
contactSchema.index({ spamScore: -1 });
contactSchema.index({ 'address.city': 1 });

// Virtual for full name
contactSchema.virtual('fullName').get(function() {
  return this.displayName || `${this.firstName} ${this.lastName || ''}`.trim();
});

// Encrypt sensitive fields before saving
contactSchema.pre('save', function(next) {
  if (this.isModified('phone') && process.env.ENCRYPTION_KEY) {
    this.phone = CryptoJS.AES.encrypt(this.phone, process.env.ENCRYPTION_KEY).toString();
  }
  if (this.isModified('email') && this.email && process.env.ENCRYPTION_KEY) {
    this.email = CryptoJS.AES.encrypt(this.email, process.env.ENCRYPTION_KEY).toString();
  }
  this.updatedAt = Date.now();
  next();
});

// Method to decrypt phone
contactSchema.methods.getDecryptedPhone = function() {
  if (!process.env.ENCRYPTION_KEY) return this.phone;
  try {
    const bytes = CryptoJS.AES.decrypt(this.phone, process.env.ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (e) {
    return this.phone;
  }
};

// Method to decrypt email
contactSchema.methods.getDecryptedEmail = function() {
  if (!this.email || !process.env.ENCRYPTION_KEY) return this.email;
  try {
    const bytes = CryptoJS.AES.decrypt(this.email, process.env.ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (e) {
    return this.email;
  }
};

// Method to calculate health score
contactSchema.methods.calculateHealthScore = function() {
  let score = 50;
  
  // Has recent contact
  if (this.lastContacted) {
    const daysSinceContact = (Date.now() - this.lastContacted) / (1000 * 60 * 60 * 24);
    if (daysSinceContact < 7) score += 20;
    else if (daysSinceContact < 30) score += 10;
    else if (daysSinceContact > 90) score -= 20;
  }
  
  // Contact frequency
  score += Math.min(this.contactFrequency * 2, 20);
  
  // Is favorite
  if (this.isFavorite) score += 10;
  
  // Has complete info
  if (this.email) score += 5;
  if (this.address.city) score += 5;
  if (this.company) score += 5;
  
  // Has notes/engagement
  if (this.notes.length > 0) score += 5;
  
  // Spam penalty
  score -= this.spamScore / 2;
  
  this.healthScore = Math.max(0, Math.min(100, score));
  return this.healthScore;
};

module.exports = mongoose.model('Contact', contactSchema);
