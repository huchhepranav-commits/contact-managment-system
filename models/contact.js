const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const contactSchema = new mongoose.Schema({
  // Basic Information
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  
  // Encrypted sensitive data
  encryptedPhone: String,
  encryptedEmail: String,
  
  // Profile & Media
  profilePhoto: {
    type: String,
    default: null
  },
  bio: {
    type: String,
    maxlength: 500
  },
  
  // Organization
  company: String,
  jobTitle: String,
  department: String,
  
  // Address
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    zipCode: String
  },
  
  // Social Links
  socialLinks: {
    linkedin: String,
    twitter: String,
    facebook: String,
    instagram: String,
    website: String
  },
  
  // Categorization
  groups: [{
    type: String,
    enum: ['Family', 'Work', 'Friends', 'Acquaintances', 'Emergency', 'VIP', 'Blocked']
  }],
  tags: [String],
  isFavorite: {
    type: Boolean,
    default: false
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  
  // Important Dates
  birthday: Date,
  anniversary: Date,
  lastContact: Date,
  lastSeen: Date,
  
  // Spam & Security
  spamScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  isSpam: {
    type: Boolean,
    default: false
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  spamReports: [{
    reportedBy: String,
    reason: {
      type: String,
      enum: ['Fraud', 'Telemarketing', 'Business', 'Personal', 'Other']
    },
    reportedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // AI & Analytics
  healthScore: {
    type: Number,
    default: 50,
    min: 0,
    max: 100
  },
  interactionCount: {
    type: Number,
    default: 0
  },
  lastInteraction: Date,
  
  // Notes & Reminders
  notes: [{
    content: String,
    createdAt: {
      type: Date,
      default: Date.now
    },
    isImportant: {
      type: Boolean,
      default: false
    }
  }],
  reminders: [{
    title: String,
    description: String,
    dueDate: Date,
    isCompleted: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Emergency Contact
  isEmergencyContact: {
    type: Boolean,
    default: false
  },
  emergencyPriority: {
    type: Number,
    default: 1,
    min: 1,
    max: 5
  },
  
  // Privacy & Sharing
  isPublic: {
    type: Boolean,
    default: false
  },
  shareToken: String,
  shareExpires: Date,
  
  // Metadata
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  lastModified: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual fields
contactSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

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

contactSchema.virtual('isBirthdayToday').get(function() {
  if (!this.birthday) return false;
  const today = new Date();
  const birthday = new Date(this.birthday);
  return today.getMonth() === birthday.getMonth() && today.getDate() === birthday.getDate();
});

contactSchema.virtual('upcomingBirthday').get(function() {
  if (!this.birthday) return false;
  const today = new Date();
  const birthday = new Date(this.birthday);
  const nextBirthday = new Date(today.getFullYear(), birthday.getMonth(), birthday.getDate());
  
  if (nextBirthday < today) {
    nextBirthday.setFullYear(today.getFullYear() + 1);
  }
  
  const daysUntil = Math.ceil((nextBirthday - today) / (1000 * 60 * 60 * 24));
  return daysUntil <= 30; // Upcoming within 30 days
});

// Encryption methods
contactSchema.methods.encryptField = function(field) {
  const algorithm = 'aes-256-cbc';
  const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipher(algorithm, key);
  let encrypted = cipher.update(field, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
};

contactSchema.methods.decryptField = function(encryptedField) {
  const algorithm = 'aes-256-cbc';
  const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
  const decipher = crypto.createDecipher(algorithm, key);
  let decrypted = decipher.update(encryptedField, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
};

// Pre-save middleware to encrypt sensitive data
contactSchema.pre('save', function(next) {
  if (this.isModified('phone')) {
    this.encryptedPhone = this.encryptField(this.phone);
  }
  if (this.isModified('email')) {
    this.encryptedEmail = this.encryptField(this.email);
  }
  next();
});

// Pre-save middleware to update lastModified
contactSchema.pre('save', function(next) {
  this.lastModified = new Date();
  next();
});

// Indexes for better performance
contactSchema.index({ firstName: 'text', lastName: 'text', email: 'text', company: 'text' });
contactSchema.index({ groups: 1 });
contactSchema.index({ isFavorite: 1 });
contactSchema.index({ birthday: 1 });
contactSchema.index({ lastContact: 1 });
contactSchema.index({ spamScore: 1 });
contactSchema.index({ healthScore: 1 });

// Static methods
contactSchema.statics.findByGroup = function(group) {
  return this.find({ groups: group });
};

contactSchema.statics.findFavorites = function() {
  return this.find({ isFavorite: true });
};

contactSchema.statics.findUpcomingBirthdays = function() {
  const today = new Date();
  const thirtyDaysFromNow = new Date(today.getTime() + (30 * 24 * 60 * 60 * 1000));
  
  return this.find({
    birthday: {
      $gte: today,
      $lte: thirtyDaysFromNow
    }
  });
};

contactSchema.statics.findSpamContacts = function() {
  return this.find({ isSpam: true });
};

contactSchema.statics.findEmergencyContacts = function() {
  return this.find({ isEmergencyContact: true }).sort({ emergencyPriority: 1 });
};

// Instance methods
contactSchema.methods.addSpamReport = function(reportedBy, reason) {
  this.spamReports.push({ reportedBy, reason });
  this.spamScore = Math.min(100, this.spamScore + 10);
  if (this.spamScore >= 70) {
    this.isSpam = true;
  }
  return this.save();
};

contactSchema.methods.updateHealthScore = function() {
  let score = 50; // Base score
  
  // Increase score based on interactions
  score += Math.min(30, this.interactionCount * 2);
  
  // Increase score for recent interactions
  if (this.lastInteraction) {
    const daysSinceLastInteraction = (new Date() - this.lastInteraction) / (1000 * 60 * 60 * 24);
    if (daysSinceLastInteraction <= 7) score += 20;
    else if (daysSinceLastInteraction <= 30) score += 10;
  }
  
  // Decrease score for spam reports
  score -= this.spamReports.length * 5;
  
  // Increase score for being a favorite
  if (this.isFavorite) score += 10;
  
  // Increase score for being verified
  if (this.isVerified) score += 5;
  
  this.healthScore = Math.max(0, Math.min(100, score));
  return this.save();
};

contactSchema.methods.addInteraction = function() {
  this.interactionCount += 1;
  this.lastInteraction = new Date();
  this.updateHealthScore();
  return this.save();
};

module.exports = mongoose.model('Contact', contactSchema);