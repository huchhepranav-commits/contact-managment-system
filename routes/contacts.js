const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Contact = require('../models/Contact');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads/profiles');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif|webp/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

// Home - Redirect to contacts list
router.get('/', (req, res) => {
  res.redirect('/contacts');
});

// List all contacts
router.get('/contacts', async (req, res) => {
  try {
    const { search, tag, favorite, verified, sort } = req.query;
    let query = {};
    
    // Apply filters
    if (tag && tag !== 'all') {
      query.tags = tag;
    }
    if (favorite === 'true') {
      query.isFavorite = true;
    }
    if (verified === 'true') {
      query.isVerified = true;
    }
    
    // Sorting
    let sortOption = {};
    switch(sort) {
      case 'name':
        sortOption = { firstName: 1 };
        break;
      case 'recent':
        sortOption = { createdAt: -1 };
        break;
      case 'healthScore':
        sortOption = { healthScore: -1 };
        break;
      default:
        sortOption = { firstName: 1 };
    }
    
    let contacts = await Contact.find(query).sort(sortOption);
    
    // Decrypt sensitive data for display
    contacts = contacts.map(contact => {
      const c = contact.toObject();
      c.phone = contact.getDecryptedPhone();
      c.email = contact.getDecryptedEmail();
      return c;
    });
    
    // Search functionality (client-side with Fuse.js for better UX)
    res.render('contacts/index', {
      title: 'All Contacts',
      contacts,
      filters: { search, tag, favorite, verified, sort }
    });
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error fetching contacts');
    res.redirect('/');
  }
});

// Show add contact form
router.get('/contacts/new', (req, res) => {
  res.render('contacts/new', { title: 'Add New Contact' });
});

// Create new contact
router.post('/contacts', upload.single('profilePhoto'), async (req, res) => {
  try {
    const contactData = {
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      displayName: req.body.displayName,
      phone: req.body.phone,
      email: req.body.email,
      alternatePhone: req.body.alternatePhone,
      alternateEmail: req.body.alternateEmail,
      company: req.body.company,
      jobTitle: req.body.jobTitle,
      website: req.body.website,
      address: {
        street: req.body.street,
        city: req.body.city,
        state: req.body.state,
        country: req.body.country,
        zipCode: req.body.zipCode
      },
      tags: req.body.tags ? (Array.isArray(req.body.tags) ? req.body.tags : [req.body.tags]) : [],
      customTags: req.body.customTags ? req.body.customTags.split(',').map(t => t.trim()) : [],
      birthday: req.body.birthday || null,
      anniversary: req.body.anniversary || null,
      isFavorite: req.body.isFavorite === 'on',
      isVerified: req.body.isVerified === 'on',
      socialLinks: {
        linkedin: req.body.linkedin,
        twitter: req.body.twitter,
        facebook: req.body.facebook,
        instagram: req.body.instagram
      }
    };
    
    if (req.file) {
      contactData.profilePhoto = '/uploads/profiles/' + req.file.filename;
    }
    
    const contact = new Contact(contactData);
    await contact.save();
    
    req.flash('success_msg', 'Contact added successfully!');
    res.redirect('/contacts');
  } catch (err) {
    console.error(err);
    req.flash('error_msg', err.message || 'Error adding contact');
    res.redirect('/contacts/new');
  }
});

// View single contact
router.get('/contacts/:id', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      req.flash('error_msg', 'Contact not found');
      return res.redirect('/contacts');
    }
    
    const contactObj = contact.toObject();
    contactObj.phone = contact.getDecryptedPhone();
    contactObj.email = contact.getDecryptedEmail();
    
    res.render('contacts/view', {
      title: contact.fullName,
      contact: contactObj
    });
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error fetching contact');
    res.redirect('/contacts');
  }
});

// Show edit form
router.get('/contacts/:id/edit', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      req.flash('error_msg', 'Contact not found');
      return res.redirect('/contacts');
    }
    
    const contactObj = contact.toObject();
    contactObj.phone = contact.getDecryptedPhone();
    contactObj.email = contact.getDecryptedEmail();
    
    res.render('contacts/edit', {
      title: 'Edit Contact',
      contact: contactObj
    });
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error fetching contact');
    res.redirect('/contacts');
  }
});

// Update contact
router.put('/contacts/:id', upload.single('profilePhoto'), async (req, res) => {
  try {
    const updateData = {
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      displayName: req.body.displayName,
      phone: req.body.phone,
      email: req.body.email,
      alternatePhone: req.body.alternatePhone,
      alternateEmail: req.body.alternateEmail,
      company: req.body.company,
      jobTitle: req.body.jobTitle,
      website: req.body.website,
      address: {
        street: req.body.street,
        city: req.body.city,
        state: req.body.state,
        country: req.body.country,
        zipCode: req.body.zipCode
      },
      tags: req.body.tags ? (Array.isArray(req.body.tags) ? req.body.tags : [req.body.tags]) : [],
      customTags: req.body.customTags ? req.body.customTags.split(',').map(t => t.trim()) : [],
      birthday: req.body.birthday || null,
      anniversary: req.body.anniversary || null,
      isFavorite: req.body.isFavorite === 'on',
      isVerified: req.body.isVerified === 'on',
      socialLinks: {
        linkedin: req.body.linkedin,
        twitter: req.body.twitter,
        facebook: req.body.facebook,
        instagram: req.body.instagram
      }
    };
    
    if (req.file) {
      updateData.profilePhoto = '/uploads/profiles/' + req.file.filename;
    }
    
    await Contact.findByIdAndUpdate(req.params.id, updateData);
    
    req.flash('success_msg', 'Contact updated successfully!');
    res.redirect(`/contacts/${req.params.id}`);
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error updating contact');
    res.redirect(`/contacts/${req.params.id}/edit`);
  }
});

// Delete contact
router.delete('/contacts/:id', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (contact && contact.profilePhoto && !contact.profilePhoto.includes('default-avatar')) {
      const photoPath = path.join(__dirname, '..', 'public', contact.profilePhoto);
      if (fs.existsSync(photoPath)) {
        fs.unlinkSync(photoPath);
      }
    }
    
    await Contact.findByIdAndDelete(req.params.id);
    req.flash('success_msg', 'Contact deleted successfully!');
    res.redirect('/contacts');
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error deleting contact');
    res.redirect('/contacts');
  }
});

// Toggle favorite
router.post('/contacts/:id/favorite', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    contact.isFavorite = !contact.isFavorite;
    await contact.save();
    res.json({ success: true, isFavorite: contact.isFavorite });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Add note to contact
router.post('/contacts/:id/notes', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    const hashtags = req.body.content.match(/#\w+/g) || [];
    
    contact.notes.push({
      content: req.body.content,
      hashtags: hashtags.map(tag => tag.slice(1))
    });
    
    await contact.save();
    req.flash('success_msg', 'Note added successfully!');
    res.redirect(`/contacts/${req.params.id}`);
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error adding note');
    res.redirect(`/contacts/${req.params.id}`);
  }
});

// Report spam
router.post('/contacts/:id/report-spam', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    
    contact.spamReports.push({
      reportedBy: req.body.reportedBy || 'Anonymous',
      category: req.body.category,
      comment: req.body.comment
    });
    
    // Calculate spam score based on reports
    contact.spamScore = Math.min(100, contact.spamReports.length * 10);
    
    if (contact.spamScore >= 50) {
      contact.isBlacklisted = true;
    }
    
    await contact.save();
    req.flash('success_msg', 'Spam report submitted successfully!');
    res.redirect(`/contacts/${req.params.id}`);
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error reporting spam');
    res.redirect(`/contacts/${req.params.id}`);
  }
});

// Blacklist toggle
router.post('/contacts/:id/blacklist', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    contact.isBlacklisted = !contact.isBlacklisted;
    await contact.save();
    res.json({ success: true, isBlacklisted: contact.isBlacklisted });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
