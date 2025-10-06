const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Fuse = require('fuse.js');
const { body, validationResult } = require('express-validator');

// Import models
const Contact = require('../models/contact');
const User = require('../models/user');

// Import middleware
const { authenticate } = require('../middleware/auth');

// Import services
const { encryptField, decryptField } = require('../services/encryptionService');
const { detectDuplicates, generateInsights } = require('../services/aiService');
const { createBackup } = require('../services/backupService');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../public/uploads/profiles');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Validation rules
const contactValidation = [
  body('firstName').trim().isLength({ min: 1, max: 50 }).withMessage('First name is required and must be less than 50 characters'),
  body('lastName').trim().isLength({ min: 1, max: 50 }).withMessage('Last name is required and must be less than 50 characters'),
  body('email').optional().isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('phone').trim().isLength({ min: 10, max: 20 }).withMessage('Phone number must be between 10 and 20 characters'),
  body('company').optional().trim().isLength({ max: 100 }),
  body('jobTitle').optional().trim().isLength({ max: 100 }),
  body('notes').optional().trim().isLength({ max: 2000 })
];

// GET /contacts - List all contacts with search and filters
router.get('/', authenticate, async (req, res) => {
  try {
    const {
      search,
      group,
      favorite,
      spam,
      page = 1,
      limit = 20,
      sort = 'lastUpdated',
      order = 'desc'
    } = req.query;

    let query = { createdBy: req.user._id, isActive: true };

    // Apply filters
    if (group) {
      query.groups = group;
    }
    if (favorite === 'true') {
      query.isFavorite = true;
    }
    if (spam === 'true') {
      query.isSpam = true;
    } else if (spam === 'false') {
      query.isSpam = false;
    }

    // Search functionality
    let contacts = [];
    if (search) {
      const allContacts = await Contact.find(query)
        .populate('createdBy', 'firstName lastName')
        .sort({ [sort]: order });

      const fuse = new Fuse(allContacts, {
        keys: [
          { name: 'firstName', weight: 0.3 },
          { name: 'lastName', weight: 0.3 },
          { name: 'email', weight: 0.2 },
          { name: 'phone', weight: 0.2 },
          { name: 'company', weight: 0.1 },
          { name: 'notes', weight: 0.1 }
        ],
        threshold: 0.3,
        includeScore: true
      });

      const results = fuse.search(search);
      contacts = results.map(result => result.item);
    } else {
      contacts = await Contact.find(query)
        .populate('createdBy', 'firstName lastName')
        .sort({ [sort]: order })
        .limit(limit * 1)
        .skip((page - 1) * limit);
    }

    const total = await Contact.countDocuments(query);

    res.render('contacts/index', {
      title: 'Contacts',
      contacts,
      search,
      group,
      favorite,
      spam,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      },
      sort,
      order
    });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load contacts',
      error
    });
  }
});

// GET /contacts/new - Show create form
router.get('/new', authenticate, (req, res) => {
  res.render('contacts/new', {
    title: 'Add New Contact'
  });
});

// POST /contacts - Create new contact
router.post('/', authenticate, upload.single('profilePhoto'), contactValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render('contacts/new', {
        title: 'Add New Contact',
        errors: errors.array(),
        formData: req.body
      });
    }

    const contactData = {
      ...req.body,
      profilePhoto: req.file ? `/uploads/profiles/${req.file.filename}` : null,
      createdBy: req.user._id,
      lastModifiedBy: req.user._id
    };

    // Encrypt sensitive fields
    if (contactData.phone) {
      contactData.phone = encryptField(contactData.phone);
    }
    if (contactData.email) {
      contactData.email = encryptField(contactData.email);
    }

    const contact = new Contact(contactData);
    await contact.save();

    // Update user stats
    await req.user.updateStats('contactsCreated');

    // Generate AI insights
    const insights = await generateInsights(contact, req.user._id);
    if (insights.duplicateContacts.length > 0) {
      contact.aiInsights.duplicateContacts = insights.duplicateContacts;
      await contact.save();
    }

    res.redirect('/contacts');
  } catch (error) {
    console.error('Error creating contact:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to create contact',
      error
    });
  }
});

// GET /contacts/:id - Show contact details
router.get('/:id', authenticate, async (req, res) => {
  try {
    const contact = await Contact.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
      isActive: true
    });

    if (!contact) {
      return res.status(404).render('404', { title: 'Contact Not Found' });
    }

    // Decrypt sensitive fields for display
    if (contact.phone) {
      contact.phone = decryptField(contact.phone);
    }
    if (contact.email) {
      contact.email = decryptField(contact.email);
    }

    // Update last seen
    contact.lastSeen = new Date();
    await contact.save();

    res.render('contacts/show', {
      title: `${contact.fullName} - Contact Details`,
      contact
    });
  } catch (error) {
    console.error('Error fetching contact:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load contact',
      error
    });
  }
});

// GET /contacts/:id/edit - Show edit form
router.get('/:id/edit', authenticate, async (req, res) => {
  try {
    const contact = await Contact.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
      isActive: true
    });

    if (!contact) {
      return res.status(404).render('404', { title: 'Contact Not Found' });
    }

    // Decrypt sensitive fields for editing
    if (contact.phone) {
      contact.phone = decryptField(contact.phone);
    }
    if (contact.email) {
      contact.email = decryptField(contact.email);
    }

    res.render('contacts/edit', {
      title: `Edit ${contact.fullName}`,
      contact
    });
  } catch (error) {
    console.error('Error fetching contact for edit:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load contact for editing',
      error
    });
  }
});

// PUT /contacts/:id - Update contact
router.put('/:id', authenticate, upload.single('profilePhoto'), contactValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render('contacts/edit', {
        title: 'Edit Contact',
        errors: errors.array(),
        contact: { ...req.body, _id: req.params.id }
      });
    }

    const contact = await Contact.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
      isActive: true
    });

    if (!contact) {
      return res.status(404).render('404', { title: 'Contact Not Found' });
    }

    // Handle profile photo update
    if (req.file) {
      // Delete old photo if exists
      if (contact.profilePhoto) {
        const oldPath = path.join(__dirname, '../public', contact.profilePhoto);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      req.body.profilePhoto = `/uploads/profiles/${req.file.filename}`;
    }

    // Encrypt sensitive fields
    if (req.body.phone) {
      req.body.phone = encryptField(req.body.phone);
    }
    if (req.body.email) {
      req.body.email = encryptField(req.body.email);
    }

    req.body.lastModifiedBy = req.user._id;
    req.body.lastUpdated = new Date();

    const updatedContact = await Contact.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.redirect(`/contacts/${req.params.id}`);
  } catch (error) {
    console.error('Error updating contact:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to update contact',
      error
    });
  }
});

// DELETE /contacts/:id - Delete contact (soft delete)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const contact = await Contact.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
      isActive: true
    });

    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }

    // Soft delete
    contact.isActive = false;
    await contact.save();

    res.json({ success: true, message: 'Contact deleted successfully' });
  } catch (error) {
    console.error('Error deleting contact:', error);
    res.status(500).json({ success: false, message: 'Failed to delete contact' });
  }
});

// POST /contacts/:id/favorite - Toggle favorite status
router.post('/:id/favorite', authenticate, async (req, res) => {
  try {
    const contact = await Contact.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
      isActive: true
    });

    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }

    contact.isFavorite = !contact.isFavorite;
    await contact.save();

    res.json({
      success: true,
      isFavorite: contact.isFavorite,
      message: `Contact ${contact.isFavorite ? 'added to' : 'removed from'} favorites`
    });
  } catch (error) {
    console.error('Error toggling favorite:', error);
    res.status(500).json({ success: false, message: 'Failed to update favorite status' });
  }
});

// POST /contacts/:id/spam - Report as spam
router.post('/:id/spam', authenticate, async (req, res) => {
  try {
    const { reason } = req.body;
    const contact = await Contact.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
      isActive: true
    });

    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }

    // Add spam report
    contact.spamReports.push({
      reportedBy: req.user._id,
      reason: reason || 'Spam'
    });

    // Update spam score
    contact.spamScore += 25;
    if (contact.spamScore >= 75) {
      contact.isSpam = true;
    }

    await contact.save();
    await req.user.updateStats('spamReports');

    res.json({
      success: true,
      spamScore: contact.spamScore,
      isSpam: contact.isSpam,
      message: 'Spam report submitted successfully'
    });
  } catch (error) {
    console.error('Error reporting spam:', error);
    res.status(500).json({ success: false, message: 'Failed to report spam' });
  }
});

// GET /contacts/analytics - Analytics dashboard
router.get('/analytics/dashboard', authenticate, async (req, res) => {
  try {
    const analytics = await Contact.getAnalytics();
    const groupDistribution = await Contact.getGroupDistribution();
    const locationDistribution = await Contact.getLocationDistribution();

    res.render('contacts/analytics', {
      title: 'Contact Analytics',
      analytics: analytics[0] || {},
      groupDistribution,
      locationDistribution
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load analytics',
      error
    });
  }
});

// GET /contacts/duplicates - Find duplicate contacts
router.get('/duplicates/find', authenticate, async (req, res) => {
  try {
    const duplicates = await detectDuplicates(req.user._id);

    res.render('contacts/duplicates', {
      title: 'Duplicate Contacts',
      duplicates
    });
  } catch (error) {
    console.error('Error finding duplicates:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to find duplicates',
      error
    });
  }
});

// POST /contacts/:id/merge - Merge duplicate contacts
router.post('/:id/merge', authenticate, async (req, res) => {
  try {
    const { duplicateId } = req.body;
    const primaryContact = await Contact.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
      isActive: true
    });

    const duplicateContact = await Contact.findOne({
      _id: duplicateId,
      createdBy: req.user._id,
      isActive: true
    });

    if (!primaryContact || !duplicateContact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }

    // Merge logic - combine data from duplicate into primary
    // This is a simplified merge - in production you'd want more sophisticated merging
    if (!primaryContact.email && duplicateContact.email) {
      primaryContact.email = duplicateContact.email;
    }
    if (!primaryContact.company && duplicateContact.company) {
      primaryContact.company = duplicateContact.company;
    }
    if (!primaryContact.notes) {
      primaryContact.notes = duplicateContact.notes;
    }

    // Mark duplicate as inactive
    duplicateContact.isActive = false;
    await duplicateContact.save();
    await primaryContact.save();

    res.json({ success: true, message: 'Contacts merged successfully' });
  } catch (error) {
    console.error('Error merging contacts:', error);
    res.status(500).json({ success: false, message: 'Failed to merge contacts' });
  }
});

// Export routes
router.get('/export/csv', authenticate, async (req, res) => {
  try {
    const contacts = await Contact.find({
      createdBy: req.user._id,
      isActive: true
    });

    // Decrypt fields for export
    const decryptedContacts = contacts.map(contact => {
      const decrypted = contact.toObject();
      if (decrypted.phone) decrypted.phone = decryptField(decrypted.phone);
      if (decrypted.email) decrypted.email = decryptField(decrypted.email);
      return decrypted;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="contacts.csv"');

    // Simple CSV generation - in production use a proper CSV library
    const csv = [
      Object.keys(decryptedContacts[0] || {}).join(','),
      ...decryptedContacts.map(contact => Object.values(contact).join(','))
    ].join('\n');

    res.send(csv);
  } catch (error) {
    console.error('Error exporting CSV:', error);
    res.status(500).json({ success: false, message: 'Failed to export contacts' });
  }
});

module.exports = router;