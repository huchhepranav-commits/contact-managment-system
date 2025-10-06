const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const csv = require('csv-parser');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const { body, validationResult } = require('express-validator');
const Contact = require('../models/contact');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../public/uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'profilePhoto') {
      // Allow only image files for profile photos
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed for profile photos'), false);
      }
    } else if (file.fieldname === 'importFile') {
      // Allow CSV files for import
      if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
        cb(null, true);
      } else {
        cb(new Error('Only CSV files are allowed for import'), false);
      }
    } else {
      cb(null, true);
    }
  }
});

// Validation rules
const contactValidation = [
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('phoneNumbers.*.number').optional().isMobilePhone().withMessage('Invalid phone number'),
  body('emails.*.address').optional().isEmail().withMessage('Invalid email address')
];

// GET /contacts - List all contacts with search and filtering
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const search = req.query.search || '';
    const group = req.query.group || '';
    const sort = req.query.sort || 'firstName';
    const order = req.query.order === 'desc' ? -1 : 1;
    const favorites = req.query.favorites === 'true';

    // Build query
    let query = {};
    
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    
    if (group) {
      query.groups = group;
    }
    
    if (favorites) {
      query.isFavorite = true;
    }

    // Get contacts
    const contacts = await Contact.find(query)
      .sort({ [sort]: order })
      .skip(skip)
      .limit(limit)
      .select('firstName lastName phoneNumbers emails profilePhoto groups isFavorite isVerified spamScore createdAt');

    const totalContacts = await Contact.countDocuments(query);
    const totalPages = Math.ceil(totalContacts / limit);

    // Get filter options
    const groups = await Contact.distinct('groups');
    
    res.render('contacts/index', {
      title: 'Contacts',
      contacts,
      currentPage: page,
      totalPages,
      totalContacts,
      search,
      group,
      sort,
      order: req.query.order || 'asc',
      favorites,
      groups,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
      nextPage: page + 1,
      prevPage: page - 1
    });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load contacts',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// GET /contacts/new - Show add contact form
router.get('/new', (req, res) => {
  res.render('contacts/form', {
    title: 'Add New Contact',
    contact: {},
    isEdit: false,
    errors: []
  });
});

// POST /contacts - Create new contact
router.post('/', upload.single('profilePhoto'), contactValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render('contacts/form', {
        title: 'Add New Contact',
        contact: req.body,
        isEdit: false,
        errors: errors.array()
      });
    }

    const contactData = {
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      displayName: req.body.displayName,
      company: req.body.company,
      jobTitle: req.body.jobTitle,
      department: req.body.department,
      website: req.body.website,
      birthday: req.body.birthday ? new Date(req.body.birthday) : null,
      anniversary: req.body.anniversary ? new Date(req.body.anniversary) : null,
      notes: req.body.notes,
      groups: Array.isArray(req.body.groups) ? req.body.groups : [req.body.groups].filter(Boolean),
      tags: req.body.tags ? req.body.tags.split(',').map(tag => tag.trim()) : [],
      isFavorite: req.body.isFavorite === 'on',
      isEmergencyContact: req.body.isEmergencyContact === 'on',
      visibility: req.body.visibility || 'private'
    };

    // Handle phone numbers
    if (req.body.phoneNumbers) {
      contactData.phoneNumbers = [];
      const phoneTypes = Array.isArray(req.body.phoneTypes) ? req.body.phoneTypes : [req.body.phoneTypes];
      const phoneNumbers = Array.isArray(req.body.phoneNumbers) ? req.body.phoneNumbers : [req.body.phoneNumbers];
      
      phoneNumbers.forEach((number, index) => {
        if (number && number.trim()) {
          contactData.phoneNumbers.push({
            type: phoneTypes[index] || 'mobile',
            number: number.trim(),
            isPrimary: index === 0
          });
        }
      });
    }

    // Handle emails
    if (req.body.emails) {
      contactData.emails = [];
      const emailTypes = Array.isArray(req.body.emailTypes) ? req.body.emailTypes : [req.body.emailTypes];
      const emails = Array.isArray(req.body.emails) ? req.body.emails : [req.body.emails];
      
      emails.forEach((email, index) => {
        if (email && email.trim()) {
          contactData.emails.push({
            type: emailTypes[index] || 'personal',
            address: email.trim(),
            isPrimary: index === 0
          });
        }
      });
    }

    // Handle addresses
    if (req.body.street || req.body.city || req.body.state) {
      contactData.addresses = [{
        type: req.body.addressType || 'home',
        street: req.body.street,
        city: req.body.city,
        state: req.body.state,
        zipCode: req.body.zipCode,
        country: req.body.country,
        isPrimary: true
      }];
    }

    // Handle profile photo
    if (req.file) {
      contactData.profilePhoto = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      };
    }

    const contact = new Contact(contactData);
    await contact.save();

    req.session.successMessage = 'Contact created successfully!';
    res.redirect(`/contacts/${contact._id}`);
  } catch (error) {
    console.error('Error creating contact:', error);
    
    // Clean up uploaded file if there was an error
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting uploaded file:', err);
      });
    }
    
    res.status(500).render('contacts/form', {
      title: 'Add New Contact',
      contact: req.body,
      isEdit: false,
      errors: [{ msg: 'Failed to create contact. Please try again.' }]
    });
  }
});

// GET /contacts/:id - Show contact details
router.get('/:id', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).render('error', {
        title: 'Contact Not Found',
        message: 'The contact you are looking for does not exist.',
        error: {}
      });
    }

    // Increment contact frequency
    contact.contactFrequency += 1;
    contact.lastContacted = new Date();
    await contact.save();

    res.render('contacts/detail', {
      title: contact.fullName,
      contact,
      successMessage: req.session.successMessage,
      errorMessage: req.session.errorMessage
    });
    
    // Clear session messages
    delete req.session.successMessage;
    delete req.session.errorMessage;
  } catch (error) {
    console.error('Error fetching contact:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load contact details',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// GET /contacts/:id/edit - Show edit contact form
router.get('/:id/edit', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).render('error', {
        title: 'Contact Not Found',
        message: 'The contact you are looking for does not exist.',
        error: {}
      });
    }

    res.render('contacts/form', {
      title: `Edit ${contact.fullName}`,
      contact,
      isEdit: true,
      errors: []
    });
  } catch (error) {
    console.error('Error fetching contact for edit:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load contact for editing',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// PUT /contacts/:id - Update contact
router.put('/:id', upload.single('profilePhoto'), contactValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const contact = await Contact.findById(req.params.id);
      return res.status(400).render('contacts/form', {
        title: `Edit ${contact.fullName}`,
        contact: { ...contact.toObject(), ...req.body },
        isEdit: true,
        errors: errors.array()
      });
    }

    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).render('error', {
        title: 'Contact Not Found',
        message: 'The contact you are looking for does not exist.',
        error: {}
      });
    }

    // Update basic fields
    contact.firstName = req.body.firstName;
    contact.lastName = req.body.lastName;
    contact.displayName = req.body.displayName;
    contact.company = req.body.company;
    contact.jobTitle = req.body.jobTitle;
    contact.department = req.body.department;
    contact.website = req.body.website;
    contact.birthday = req.body.birthday ? new Date(req.body.birthday) : null;
    contact.anniversary = req.body.anniversary ? new Date(req.body.anniversary) : null;
    contact.notes = req.body.notes;
    contact.groups = Array.isArray(req.body.groups) ? req.body.groups : [req.body.groups].filter(Boolean);
    contact.tags = req.body.tags ? req.body.tags.split(',').map(tag => tag.trim()) : [];
    contact.isFavorite = req.body.isFavorite === 'on';
    contact.isEmergencyContact = req.body.isEmergencyContact === 'on';
    contact.visibility = req.body.visibility || 'private';

    // Update phone numbers
    contact.phoneNumbers = [];
    if (req.body.phoneNumbers) {
      const phoneTypes = Array.isArray(req.body.phoneTypes) ? req.body.phoneTypes : [req.body.phoneTypes];
      const phoneNumbers = Array.isArray(req.body.phoneNumbers) ? req.body.phoneNumbers : [req.body.phoneNumbers];
      
      phoneNumbers.forEach((number, index) => {
        if (number && number.trim()) {
          contact.phoneNumbers.push({
            type: phoneTypes[index] || 'mobile',
            number: number.trim(),
            isPrimary: index === 0
          });
        }
      });
    }

    // Update emails
    contact.emails = [];
    if (req.body.emails) {
      const emailTypes = Array.isArray(req.body.emailTypes) ? req.body.emailTypes : [req.body.emailTypes];
      const emails = Array.isArray(req.body.emails) ? req.body.emails : [req.body.emails];
      
      emails.forEach((email, index) => {
        if (email && email.trim()) {
          contact.emails.push({
            type: emailTypes[index] || 'personal',
            address: email.trim(),
            isPrimary: index === 0
          });
        }
      });
    }

    // Update address
    contact.addresses = [];
    if (req.body.street || req.body.city || req.body.state) {
      contact.addresses.push({
        type: req.body.addressType || 'home',
        street: req.body.street,
        city: req.body.city,
        state: req.body.state,
        zipCode: req.body.zipCode,
        country: req.body.country,
        isPrimary: true
      });
    }

    // Handle profile photo update
    if (req.file) {
      // Delete old photo if exists
      if (contact.profilePhoto && contact.profilePhoto.filename) {
        const oldPhotoPath = path.join(__dirname, '../public/uploads', contact.profilePhoto.filename);
        fs.unlink(oldPhotoPath, (err) => {
          if (err) console.error('Error deleting old photo:', err);
        });
      }
      
      contact.profilePhoto = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      };
    }

    await contact.save();

    req.session.successMessage = 'Contact updated successfully!';
    res.redirect(`/contacts/${contact._id}`);
  } catch (error) {
    console.error('Error updating contact:', error);
    
    // Clean up uploaded file if there was an error
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting uploaded file:', err);
      });
    }
    
    req.session.errorMessage = 'Failed to update contact. Please try again.';
    res.redirect(`/contacts/${req.params.id}/edit`);
  }
});

// DELETE /contacts/:id - Delete contact
router.delete('/:id', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    // Delete profile photo if exists
    if (contact.profilePhoto && contact.profilePhoto.filename) {
      const photoPath = path.join(__dirname, '../public/uploads', contact.profilePhoto.filename);
      fs.unlink(photoPath, (err) => {
        if (err) console.error('Error deleting photo:', err);
      });
    }

    await Contact.findByIdAndDelete(req.params.id);
    
    if (req.headers.accept && req.headers.accept.includes('application/json')) {
      res.json({ success: true, message: 'Contact deleted successfully' });
    } else {
      req.session.successMessage = 'Contact deleted successfully!';
      res.redirect('/contacts');
    }
  } catch (error) {
    console.error('Error deleting contact:', error);
    if (req.headers.accept && req.headers.accept.includes('application/json')) {
      res.status(500).json({ error: 'Failed to delete contact' });
    } else {
      req.session.errorMessage = 'Failed to delete contact. Please try again.';
      res.redirect('/contacts');
    }
  }
});

// POST /contacts/:id/favorite - Toggle favorite status
router.post('/:id/favorite', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    contact.isFavorite = !contact.isFavorite;
    await contact.save();

    res.json({ 
      success: true, 
      isFavorite: contact.isFavorite,
      message: contact.isFavorite ? 'Added to favorites' : 'Removed from favorites'
    });
  } catch (error) {
    console.error('Error toggling favorite:', error);
    res.status(500).json({ error: 'Failed to update favorite status' });
  }
});

// POST /contacts/:id/spam - Report spam
router.post('/:id/spam', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    const spamReport = {
      reportedBy: req.body.reportedBy || 'Anonymous',
      category: req.body.category || 'spam',
      description: req.body.description || '',
      reportDate: new Date()
    };

    await contact.addSpamReport(spamReport);

    res.json({ 
      success: true, 
      spamScore: contact.spamScore,
      message: 'Spam report submitted successfully'
    });
  } catch (error) {
    console.error('Error reporting spam:', error);
    res.status(500).json({ error: 'Failed to report spam' });
  }
});

// GET /contacts/export/csv - Export contacts to CSV
router.get('/export/csv', async (req, res) => {
  try {
    const contacts = await Contact.find().lean();
    
    const csvWriter = createCsvWriter({
      path: path.join(__dirname, '../public/exports/contacts.csv'),
      header: [
        { id: 'firstName', title: 'First Name' },
        { id: 'lastName', title: 'Last Name' },
        { id: 'primaryPhone', title: 'Phone' },
        { id: 'primaryEmail', title: 'Email' },
        { id: 'company', title: 'Company' },
        { id: 'jobTitle', title: 'Job Title' },
        { id: 'groups', title: 'Groups' },
        { id: 'tags', title: 'Tags' },
        { id: 'birthday', title: 'Birthday' },
        { id: 'notes', title: 'Notes' }
      ]
    });

    const records = contacts.map(contact => ({
      firstName: contact.firstName,
      lastName: contact.lastName,
      primaryPhone: contact.phoneNumbers && contact.phoneNumbers[0] ? contact.phoneNumbers[0].number : '',
      primaryEmail: contact.emails && contact.emails[0] ? contact.emails[0].address : '',
      company: contact.company || '',
      jobTitle: contact.jobTitle || '',
      groups: contact.groups ? contact.groups.join(', ') : '',
      tags: contact.tags ? contact.tags.join(', ') : '',
      birthday: contact.birthday ? contact.birthday.toISOString().split('T')[0] : '',
      notes: contact.notes || ''
    }));

    await csvWriter.writeRecords(records);
    
    res.download(path.join(__dirname, '../public/exports/contacts.csv'), 'contacts.csv');
  } catch (error) {
    console.error('Error exporting contacts:', error);
    res.status(500).json({ error: 'Failed to export contacts' });
  }
});

// POST /contacts/import/csv - Import contacts from CSV
router.post('/import/csv', upload.single('importFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const results = [];
    const errors = [];

    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        let imported = 0;
        let skipped = 0;

        for (const row of results) {
          try {
            if (!row.firstName || !row.lastName) {
              errors.push(`Row skipped: Missing first name or last name`);
              skipped++;
              continue;
            }

            const contactData = {
              firstName: row.firstName.trim(),
              lastName: row.lastName.trim(),
              company: row.company || '',
              jobTitle: row.jobTitle || '',
              notes: row.notes || '',
              groups: row.groups ? row.groups.split(',').map(g => g.trim()) : [],
              tags: row.tags ? row.tags.split(',').map(t => t.trim()) : [],
              birthday: row.birthday ? new Date(row.birthday) : null
            };

            if (row.phone) {
              contactData.phoneNumbers = [{
                type: 'mobile',
                number: row.phone.trim(),
                isPrimary: true
              }];
            }

            if (row.email) {
              contactData.emails = [{
                type: 'personal',
                address: row.email.trim(),
                isPrimary: true
              }];
            }

            const contact = new Contact(contactData);
            await contact.save();
            imported++;
          } catch (error) {
            errors.push(`Row error: ${error.message}`);
            skipped++;
          }
        }

        // Clean up uploaded file
        fs.unlink(req.file.path, (err) => {
          if (err) console.error('Error deleting import file:', err);
        });

        res.json({
          success: true,
          imported,
          skipped,
          errors: errors.slice(0, 10) // Limit error messages
        });
      });
  } catch (error) {
    console.error('Error importing contacts:', error);
    res.status(500).json({ error: 'Failed to import contacts' });
  }
});

module.exports = router;