const mongoose = require('mongoose');
const crypto = require('crypto');

// Encryption helper functions
const algorithm = 'aes-256-cbc';
const secretKey = process.env.ENCRYPTION_KEY || 'your-32-character-secret-key-here!';

function encrypt(text) {
  if (!text) return text;
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipher(algorithm, secretKey);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(text) {
  if (!text || !text.includes(':')) return text;
  const textParts = text.split(':');
  const iv = Buffer.from(textParts.shift(), 'hex');
  const encryptedText = textParts.join(':');
  const decipher = crypto.createDecipher(algorithm, secretKey);
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

const contactSchema = new mongoose.Schema({
  // Basic Information
  firstName: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  displayName: {
    type: String,
    trim: true
  },
  
  // Contact Information (Encrypted)
  phoneNumbers: [{
    type: {
      type: String,
      enum: ['mobile', 'home', 'work', 'other'],
      default: 'mobile'
    },
    number: {
      type: String,
      required: true,
      set: encrypt,
      get: decrypt
    },
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  emails: [{
    type: {
      type: String,
      enum: ['personal', 'work', 'other'],
      default: 'personal'
    },
    address: {
      type: String,
      required: true,
      set: encrypt,
      get: decrypt
    },
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  
  // Address Information
  addresses: [{
    type: {
      type: String,
      enum: ['home', 'work', 'other'],
      default: 'home'
    },
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String,
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  
  // Professional Information
  company: String,
  jobTitle: String,
  department: String,
  website: String,
  
  // Social Media
  socialMedia: [{
    platform: {
      type: String,
      enum: ['facebook', 'twitter', 'linkedin', 'instagram', 'whatsapp', 'telegram', 'other']
    },
    username: String,
    url: String
  }],
  
  // Personal Information
  birthday: Date,
  anniversary: Date,
  notes: String,
  
  // Profile Photo
  profilePhoto: {
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    uploadDate: {
      type: Date,
      default: Date.now
    }
  },
  
  // Organization & Categorization
  groups: [{
    type: String,
    enum: ['family', 'friends', 'work', 'business', 'emergency', 'other'],
    default: 'other'
  }],
  tags: [String],
  
  // Status & Preferences
  isFavorite: {
    type: Boolean,
    default: false
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  isEmergencyContact: {
    type: Boolean,
    default: false
  },
  
  // Spam & Trust Score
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
      enum: ['fraud', 'telemarketing', 'spam', 'harassment', 'other']
    },
    reportDate: {
      type: Date,
      default: Date.now
    },
    description: String
  }],
  trustScore: {
    type: Number,
    default: 50,
    min: 0,
    max: 100
  },
  
  // Engagement & Analytics
  contactFrequency: {
    type: Number,
    default: 0
  },
  lastContacted: Date,
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  createdBy: String,
  
  // AI Insights
  aiInsights: {
    relationship: String,
    importance: {
      type: Number,
      min: 1,
      max: 10,
      default: 5
    },
    suggestedTags: [String],
    duplicateSuggestions: [String],
    engagementPattern: String
  },
  
  // Reminders & Notifications
  reminders: [{
    type: {
      type: String,
      enum: ['birthday', 'anniversary', 'call', 'meeting', 'follow-up', 'other']
    },
    message: String,
    date: Date,
    isRecurring: {
      type: Boolean,
      default: false
    },
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'yearly']
    },
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  
  // Privacy & Visibility
  visibility: {
    type: String,
    enum: ['private', 'contacts', 'public'],
    default: 'private'
  },
  
  // Metadata
  source: {
    type: String,
    enum: ['manual', 'import', 'sync', 'api'],
    default: 'manual'
  },
  syncData: {
    googleId: String,
    outlookId: String,
    lastSync: Date
  }
}, {
  timestamps: true,
  toJSON: { getters: true },
  toObject: { getters: true }
});

// Indexes for better performance
contactSchema.index({ firstName: 1, lastName: 1 });
contactSchema.index({ 'phoneNumbers.number': 1 });
contactSchema.index({ 'emails.address': 1 });
contactSchema.index({ groups: 1 });
contactSchema.index({ tags: 1 });
contactSchema.index({ isFavorite: 1 });
contactSchema.index({ spamScore: 1 });
contactSchema.index({ trustScore: 1 });
contactSchema.index({ createdAt: -1 });

// Virtual for full name
contactSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`.trim();
});

// Virtual for primary phone
contactSchema.virtual('primaryPhone').get(function() {
  const primary = this.phoneNumbers.find(phone => phone.isPrimary);
  return primary ? primary.number : (this.phoneNumbers[0] ? this.phoneNumbers[0].number : null);
});

// Virtual for primary email
contactSchema.virtual('primaryEmail').get(function() {
  const primary = this.emails.find(email => email.isPrimary);
  return primary ? primary.address : (this.emails[0] ? this.emails[0].address : null);
});

// Virtual for age calculation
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

// Virtual for days until birthday
contactSchema.virtual('daysUntilBirthday').get(function() {
  if (!this.birthday) return null;
  const today = new Date();
  const thisYear = today.getFullYear();
  const birthday = new Date(thisYear, this.birthday.getMonth(), this.birthday.getDate());
  
  if (birthday < today) {
    birthday.setFullYear(thisYear + 1);
  }
  
  const diffTime = birthday - today;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Pre-save middleware
contactSchema.pre('save', function(next) {
  // Update displayName if not set
  if (!this.displayName) {
    this.displayName = this.fullName;
  }
  
  // Update lastUpdated
  this.lastUpdated = new Date();
  
  // Ensure only one primary phone and email
  if (this.phoneNumbers && this.phoneNumbers.length > 0) {
    let hasPrimary = false;
    this.phoneNumbers.forEach((phone, index) => {
      if (phone.isPrimary && hasPrimary) {
        phone.isPrimary = false;
      } else if (phone.isPrimary) {
        hasPrimary = true;
      }
    });
    if (!hasPrimary && this.phoneNumbers.length > 0) {
      this.phoneNumbers[0].isPrimary = true;
    }
  }
  
  if (this.emails && this.emails.length > 0) {
    let hasPrimary = false;
    this.emails.forEach((email, index) => {
      if (email.isPrimary && hasPrimary) {
        email.isPrimary = false;
      } else if (email.isPrimary) {
        hasPrimary = true;
      }
    });
    if (!hasPrimary && this.emails.length > 0) {
      this.emails[0].isPrimary = true;
    }
  }
  
  next();
});

// Static methods
contactSchema.statics.findByPhone = function(phoneNumber) {
  return this.find({ 'phoneNumbers.number': phoneNumber });
};

contactSchema.statics.findByEmail = function(email) {
  return this.find({ 'emails.address': email });
};

contactSchema.statics.findFavorites = function() {
  return this.find({ isFavorite: true }).sort({ firstName: 1, lastName: 1 });
};

contactSchema.statics.findByGroup = function(group) {
  return this.find({ groups: group }).sort({ firstName: 1, lastName: 1 });
};

contactSchema.statics.findUpcomingBirthdays = function(days = 7) {
  const today = new Date();
  const futureDate = new Date();
  futureDate.setDate(today.getDate() + days);
  
  return this.find({
    birthday: { $exists: true },
    $expr: {
      $and: [
        {
          $gte: [
            {
              $dayOfYear: {
                $dateFromParts: {
                  year: { $year: today },
                  month: { $month: '$birthday' },
                  day: { $dayOfMonth: '$birthday' }
                }
              }
            },
            { $dayOfYear: today }
          ]
        },
        {
          $lte: [
            {
              $dayOfYear: {
                $dateFromParts: {
                  year: { $year: today },
                  month: { $month: '$birthday' },
                  day: { $dayOfMonth: '$birthday' }
                }
              }
            },
            { $dayOfYear: futureDate }
          ]
        }
      ]
    }
  }).sort({ birthday: 1 });
};

// Instance methods
contactSchema.methods.addSpamReport = function(reportData) {
  this.spamReports.push(reportData);
  this.spamScore = Math.min(100, this.spamScore + 10);
  return this.save();
};

contactSchema.methods.incrementContactFrequency = function() {
  this.contactFrequency += 1;
  this.lastContacted = new Date();
  return this.save();
};

contactSchema.methods.addReminder = function(reminderData) {
  this.reminders.push(reminderData);
  return this.save();
};

module.exports = mongoose.model('Contact', contactSchema);