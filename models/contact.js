import mongoose from 'mongoose';
import { encryptString, decryptString } from '../utils/security.js';

const { Schema } = mongoose;

const addressSchema = new Schema(
  {
    street: String,
    city: String,
    state: String,
    postalCode: String,
    country: String,
  },
  { _id: false }
);

const noteSchema = new Schema(
  {
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const tagSchema = new Schema(
  {
    label: { type: String, trim: true },
  },
  { _id: false }
);

const contactSchema = new Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, trim: true },

    // Sensitive fields stored encrypted-at-rest
    phoneEncrypted: { type: String, default: '' },
    emailEncrypted: { type: String, default: '' },

    // Virtual plain fields (not persisted)
    phone: { type: String, required: false },
    email: { type: String, required: false },

    company: { type: String, trim: true },
    jobTitle: { type: String, trim: true },
    website: { type: String, trim: true },

    birthday: { type: Date },

    // Profile photo path (local uploads)
    photoPath: { type: String, default: '' },

    favorite: { type: Boolean, default: false },

    tags: [tagSchema],
    notes: [noteSchema],

    address: addressSchema,

    spamScore: { type: Number, default: 0, min: 0, max: 100 },
    isBlacklisted: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: false },
    visibilityOptIn: { type: Boolean, default: false },

    lastSeenAt: { type: Date },
    lastUpdatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Indexes for search and analytics
contactSchema.index({ firstName: 1, lastName: 1 });
contactSchema.index({ 'address.city': 1, 'address.state': 1 });
contactSchema.index({ tags: 1, favorite: 1 });

// Pre-save hook to persist encrypted sensitive fields
contactSchema.pre('save', function preSave(next) {
  if (this.isModified('phone')) {
    this.phoneEncrypted = encryptString(this.phone);
  }
  if (this.isModified('email')) {
    this.emailEncrypted = encryptString(this.email);
  }
  this.lastUpdatedAt = new Date();
  next();
});

// Ensure updates via findOneAndUpdate also encrypt
contactSchema.pre('findOneAndUpdate', function preFou(next) {
  const update = this.getUpdate() || {};
  if (Object.prototype.hasOwnProperty.call(update, 'phone')) {
    update.phoneEncrypted = encryptString(update.phone);
    delete update.phone;
  }
  if (Object.prototype.hasOwnProperty.call(update, 'email')) {
    update.emailEncrypted = encryptString(update.email);
    delete update.email;
  }
  update.lastUpdatedAt = new Date();
  this.setUpdate(update);
  next();
});

// Virtual getters to expose decrypted values
contactSchema.virtual('phonePlain').get(function getPhone() {
  return decryptString(this.phoneEncrypted);
});
contactSchema.virtual('emailPlain').get(function getEmail() {
  return decryptString(this.emailEncrypted);
});

// Derived virtuals
contactSchema.virtual('fullName').get(function fullName() {
  return [this.firstName, this.lastName].filter(Boolean).join(' ');
});

export default mongoose.model('Contact', contactSchema);
