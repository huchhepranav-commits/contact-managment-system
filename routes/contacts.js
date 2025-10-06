const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const csv = require('csv-parser');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const vcard = require('vcard-json');
const Contact = require('../models/contact');
const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = './public/uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'contact-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

// Home page - Dashboard
router.get('/', async (req, res) => {
  try {
    const stats = await getDashboardStats();
    const recentContacts = await Contact.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('firstName lastName email phone profilePhoto createdAt');
    
    const upcomingBirthdays = await Contact.findUpcomingBirthdays()
      .limit(5)
      .select('firstName lastName birthday profilePhoto');
    
    res.render('dashboard', {
      title: 'Dashboard',
      stats,
      recentContacts,
      upcomingBirthdays
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).render('error', { 
      title: 'Error', 
      message: 'Failed to load dashboard' 
    });
  }
});

// Contacts list page
router.get('/contacts', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const group = req.query.group;
    const favorite = req.query.favorite;
    const search = req.query.search;
    
    let query = {};
    
    if (group) query.groups = group;
    if (favorite === 'true') query.isFavorite = true;
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } }
      ];
    }
    
    const contacts = await Contact.find(query)
      .sort({ firstName: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('firstName lastName email phone profilePhoto groups isFavorite createdAt');
    
    const total = await Contact.countDocuments(query);
    const totalPages = Math.ceil(total / limit);
    
    res.render('contacts/list', {
      title: 'All Contacts',
      contacts,
      pagination: {
        currentPage: page,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
        nextPage: page + 1,
        prevPage: page - 1
      },
      filters: { group, favorite, search }
    });
  } catch (error) {
    console.error('Contacts list error:', error);
    res.status(500).render('error', { 
      title: 'Error', 
      message: 'Failed to load contacts' 
    });
  }
});

// Add contact form
router.get('/contacts/add', (req, res) => {
  res.render('contacts/add', {
    title: 'Add New Contact',
    contact: {}
  });
});

// Create new contact
router.post('/contacts', upload.single('profilePhoto'), async (req, res) => {
  try {
    const contactData = req.body;
    
    if (req.file) {
      contactData.profilePhoto = `/uploads/${req.file.filename}`;
    }
    
    // Convert groups string to array
    if (contactData.groups) {
      contactData.groups = contactData.groups.split(',').map(g => g.trim()).filter(g => g);
    }
    
    // Convert tags string to array
    if (contactData.tags) {
      contactData.tags = contactData.tags.split(',').map(t => t.trim()).filter(t => t);
    }
    
    const contact = new Contact(contactData);
    await contact.save();
    
    req.session.success = 'Contact added successfully!';
    res.redirect('/contacts');
  } catch (error) {
    console.error('Create contact error:', error);
    req.session.error = 'Failed to create contact: ' + error.message;
    res.redirect('/contacts/add');
  }
});

// View contact details
router.get('/contacts/:id', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).render('error', {
        title: 'Contact Not Found',
        message: 'The contact you are looking for does not exist.'
      });
    }
    
    res.render('contacts/detail', {
      title: `${contact.fullName} - Contact Details`,
      contact
    });
  } catch (error) {
    console.error('Contact detail error:', error);
    res.status(500).render('error', { 
      title: 'Error', 
      message: 'Failed to load contact details' 
    });
  }
});

// Edit contact form
router.get('/contacts/:id/edit', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).render('error', {
        title: 'Contact Not Found',
        message: 'The contact you are looking for does not exist.'
      });
    }
    
    res.render('contacts/edit', {
      title: `Edit ${contact.fullName}`,
      contact
    });
  } catch (error) {
    console.error('Edit contact error:', error);
    res.status(500).render('error', { 
      title: 'Error', 
      message: 'Failed to load contact for editing' 
    });
  }
});

// Update contact
router.put('/contacts/:id', upload.single('profilePhoto'), async (req, res) => {
    try {
        const contactData = req.body;
        
        if (req.file) {
            contactData.profilePhoto = `/uploads/${req.file.filename}`;
        }
        
        // Convert groups string to array
        if (contactData.groups) {
            contactData.groups = contactData.groups.split(',').map(g => g.trim()).filter(g => g);
        }
        
        // Convert tags string to array
        if (contactData.tags) {
            contactData.tags = contactData.tags.split(',').map(t => t.trim()).filter(t => t);
        }
        
        const contact = await Contact.findByIdAndUpdate(req.params.id, contactData, { new: true });
        if (!contact) {
            return res.status(404).json({ error: 'Contact not found' });
        }
        
        req.session.success = 'Contact updated successfully!';
        res.redirect(`/contacts/${contact._id}`);
    } catch (error) {
        console.error('Update contact error:', error);
        req.session.error = 'Failed to update contact: ' + error.message;
        res.redirect(`/contacts/${req.params.id}/edit`);
    }
});

// Delete contact
router.delete('/contacts/:id', async (req, res) => {
  try {
    const contact = await Contact.findByIdAndDelete(req.params.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    
    // Delete profile photo if exists
    if (contact.profilePhoto) {
      const photoPath = path.join(__dirname, '..', 'public', contact.profilePhoto);
      if (fs.existsSync(photoPath)) {
        fs.unlinkSync(photoPath);
      }
    }
    
    req.session.success = 'Contact deleted successfully!';
    res.json({ success: true });
  } catch (error) {
    console.error('Delete contact error:', error);
    res.status(500).json({ error: 'Failed to delete contact' });
  }
});

// Toggle favorite
router.patch('/contacts/:id/favorite', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    
    contact.isFavorite = !contact.isFavorite;
    await contact.save();
    
    res.json({ 
      success: true, 
      isFavorite: contact.isFavorite 
    });
  } catch (error) {
    console.error('Toggle favorite error:', error);
    res.status(500).json({ error: 'Failed to update favorite status' });
  }
});

// Search contacts (AJAX)
router.get('/search', async (req, res) => {
  try {
    const query = req.query.q;
    if (!query) {
      return res.json([]);
    }
    
    const contacts = await Contact.find({
      $or: [
        { firstName: { $regex: query, $options: 'i' } },
        { lastName: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { company: { $regex: query, $options: 'i' } }
      ]
    })
    .limit(10)
    .select('firstName lastName email phone profilePhoto groups isFavorite');
    
    res.json(contacts);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Analytics dashboard
router.get('/analytics', async (req, res) => {
  try {
    const stats = await getDashboardStats();
    const groupStats = await getGroupStatistics();
    const monthlyStats = await getMonthlyStatistics();
    
    res.render('analytics', {
      title: 'Analytics Dashboard',
      stats,
      groupStats,
      monthlyStats
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).render('error', { 
      title: 'Error', 
      message: 'Failed to load analytics' 
    });
  }
});

// Export contacts
router.get('/export/:format', async (req, res) => {
  try {
    const format = req.params.format;
    const contacts = await Contact.find().select('-encryptedPhone -encryptedEmail');
    
    if (format === 'csv') {
      const csvWriter = createCsvWriter({
        path: 'contacts.csv',
        header: [
          { id: 'firstName', title: 'First Name' },
          { id: 'lastName', title: 'Last Name' },
          { id: 'email', title: 'Email' },
          { id: 'phone', title: 'Phone' },
          { id: 'company', title: 'Company' },
          { id: 'jobTitle', title: 'Job Title' },
          { id: 'groups', title: 'Groups' },
          { id: 'isFavorite', title: 'Favorite' },
          { id: 'createdAt', title: 'Created At' }
        ]
      });
      
      await csvWriter.writeRecords(contacts);
      res.download('contacts.csv');
    } else if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=contacts.json');
      res.json(contacts);
    } else if (format === 'vcard') {
      const vcardData = contacts.map(contact => {
        return vcard({
          name: {
            first: contact.firstName,
            last: contact.lastName
          },
          email: contact.email,
          phone: contact.phone,
          organization: contact.company,
          title: contact.jobTitle
        });
      }).join('\n');
      
      res.setHeader('Content-Type', 'text/vcard');
      res.setHeader('Content-Disposition', 'attachment; filename=contacts.vcf');
      res.send(vcardData);
    }
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Export failed' });
  }
});

// Import contacts
router.post('/import', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const filePath = req.file.path;
    const contacts = [];
    
    if (req.file.mimetype === 'text/csv') {
      // Handle CSV import
      await new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
          .pipe(csv())
          .on('data', (row) => {
            contacts.push({
              firstName: row['First Name'] || row.firstName,
              lastName: row['Last Name'] || row.lastName,
              email: row.Email || row.email,
              phone: row.Phone || row.phone,
              company: row.Company || row.company,
              jobTitle: row['Job Title'] || row.jobTitle,
              groups: row.Groups ? row.Groups.split(',').map(g => g.trim()) : []
            });
          })
          .on('end', resolve)
          .on('error', reject);
      });
    } else if (req.file.mimetype === 'application/json') {
      // Handle JSON import
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      contacts.push(...data);
    }
    
    // Insert contacts
    const result = await Contact.insertMany(contacts, { ordered: false });
    
    // Clean up uploaded file
    fs.unlinkSync(filePath);
    
    res.json({ 
      success: true, 
      imported: result.length,
      message: `Successfully imported ${result.length} contacts`
    });
  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({ error: 'Import failed: ' + error.message });
  }
});

// Spam reporting
router.post('/contacts/:id/spam', async (req, res) => {
  try {
    const { reason } = req.body;
    const contact = await Contact.findById(req.params.id);
    
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    
    await contact.addSpamReport('anonymous', reason);
    
    res.json({ success: true, spamScore: contact.spamScore });
  } catch (error) {
    console.error('Spam report error:', error);
    res.status(500).json({ error: 'Failed to report spam' });
  }
});

// Helper functions
async function getDashboardStats() {
  const totalContacts = await Contact.countDocuments();
  const favoriteContacts = await Contact.countDocuments({ isFavorite: true });
  const spamContacts = await Contact.countDocuments({ isSpam: true });
  const emergencyContacts = await Contact.countDocuments({ isEmergencyContact: true });
  const upcomingBirthdays = await Contact.countDocuments({
    birthday: {
      $gte: new Date(),
      $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    }
  });
  
  return {
    totalContacts,
    favoriteContacts,
    spamContacts,
    emergencyContacts,
    upcomingBirthdays
  };
}

async function getGroupStatistics() {
  const pipeline = [
    { $unwind: '$groups' },
    { $group: { _id: '$groups', count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ];
  
  return await Contact.aggregate(pipeline);
}

async function getMonthlyStatistics() {
  const pipeline = [
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' }
        },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
    { $limit: 12 }
  ];
  
  return await Contact.aggregate(pipeline);
}

module.exports = router;