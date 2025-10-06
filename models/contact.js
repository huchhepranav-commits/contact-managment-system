const mongoose = require('mongoose');
const fieldEncryption = require('mongoose-field-encryption').fieldEncryption;

const ContactSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, trim: true },
    phone: { type: String, required: true, trim: true, index: true },
    email: { type: String, trim: true, lowercase: true, index: true },
    company: { type: String, trim: true },
    jobTitle: { type: String, trim: true },
    address: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true },
    zip: { type: String, trim: true },

    // Groups/Tags
    tags: [{ type: String, index: true }],

    // Favorites
    isFavorite: { type: Boolean, default: false, index: true },

    // Blacklist & Spam
    isBlacklisted: { type: Boolean, default: false, index: true },
    spamReports: [
      {
        category: {
          type: String,
          enum: ['Fraud', 'Telemarketing', 'Business', 'Personal', 'Other'],
          default: 'Other',
        },
        comment: { type: String, trim: true },
        reportedAt: { type: Date, default: Date.now },
      },
    ],
    spamScore: { type: Number, default: 0, min: 0, max: 100 },

    // AI/Insights fields
    verified: { type: Boolean, default: false },
    lastSeenAt: { type: Date },
    lastUpdatedAt: { type: Date },
    healthScore: { type: Number, default: 50, min: 0, max: 100 },

    // Notes
    notes: { type: String, trim: true },

    // Birthdays and reminders
    birthday: { type: Date },
    reminderRules: [
      {
        label: { type: String, required: true },
        cron: { type: String, required: true },
        isActive: { type: Boolean, default: true },
      },
    ],

    // Profile photo path (uploaded file)
    photoPath: { type: String },

    // Global directory visibility
    isPublic: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

// Encryption for sensitive fields
ContactSchema.plugin(fieldEncryption, {
  fields: ['phone', 'email', 'address'],
  secret: process.env.FIELD_ENCRYPTION_SECRET || 'dev_secret_change_me',
  saltGenerator: function (secret) {
    return '1234567890123456';
  },
});

ContactSchema.index({ firstName: 'text', lastName: 'text', company: 'text', tags: 'text' });

module.exports = mongoose.model('Contact', ContactSchema);
