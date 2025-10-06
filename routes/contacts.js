const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { parse } = require('csv-parse/sync');
const { stringify } = require('csv-stringify/sync');
const vCardsJS = require('vcards-js');
const Contact = require('../models/contact');

const router = express.Router();

// Multer for profile photos
const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
const sanitizeFilename = (name) => name.replace(/[^a-zA-Z0-9._-]/g, '_');
const photoStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname) || '';
    const base = path.basename(file.originalname, ext);
    cb(null, `${Date.now()}_${sanitizeFilename(base)}${ext}`);
  },
});
const imageMimes = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
const photoUpload = multer({
  storage: photoStorage,
  fileFilter: (req, file, cb) => {
    if (!imageMimes.has(file.mimetype)) {
      return cb(new Error('Only image uploads are allowed'));
    }
    cb(null, true);
  },
  limits: { fileSize: 4 * 1024 * 1024 },
});

// Multer for import files (keep in memory)
const importUpload = multer({ storage: multer.memoryStorage() });

function parseTagsToArray(tagsInput) {
  if (!tagsInput) return [];
  if (Array.isArray(tagsInput)) return tagsInput.filter(Boolean).map((t) => String(t).trim()).filter(Boolean);
  return String(tagsInput)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

// List contacts
router.get(['/','/contacts'], async (req, res, next) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 }).lean();

    const contactsForClient = contacts.map((c) => ({
      _id: c._id,
      name: [c.firstName, c.lastName].filter(Boolean).join(' '),
      phone: c.phone,
      email: c.email,
      city: c.city,
      state: c.state,
      company: c.company,
      tags: c.tags || [],
      isFavorite: !!c.isFavorite,
      isBlacklisted: !!c.isBlacklisted,
      spamScore: c.spamScore || 0,
    }));

    res.render('contacts/index', { title: 'Contacts', contacts, contactsForClient });
  } catch (err) {
    next(err);
  }
});

// New contact form
router.get('/contacts/new', (req, res) => {
  res.render('contacts/new', { title: 'Add Contact' });
});

// Create contact
router.post('/contacts', photoUpload.single('photo'), async (req, res, next) => {
  try {
    const {
      firstName,
      lastName,
      phone,
      email,
      company,
      jobTitle,
      address,
      city,
      state,
      country,
      zip,
      notes,
      birthday,
      tags,
      isPublic,
    } = req.body;

    const contact = new Contact({
      firstName,
      lastName,
      phone,
      email,
      company,
      jobTitle,
      address,
      city,
      state,
      country,
      zip,
      notes,
      birthday: birthday ? new Date(birthday) : undefined,
      tags: parseTagsToArray(tags),
      isPublic: !!isPublic,
      lastUpdatedAt: new Date(),
    });

    if (req.file) {
      contact.photoPath = `/uploads/${req.file.filename}`;
    }

    await contact.save();
    res.redirect('/contacts');
  } catch (err) {
    next(err);
  }
});

// Show contact
router.get('/contacts/:id', async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) return res.status(404).send('Not found');

    contact.lastSeenAt = new Date();
    await contact.save();

    res.render('contacts/show', { title: 'Contact Detail', contact });
  } catch (err) {
    next(err);
  }
});

// Edit form
router.get('/contacts/:id/edit', async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id).lean();
    if (!contact) return res.status(404).send('Not found');
    res.render('contacts/edit', { title: 'Edit Contact', contact });
  } catch (err) {
    next(err);
  }
});

// Update contact
router.post('/contacts/:id', photoUpload.single('photo'), async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) return res.status(404).send('Not found');

    const {
      firstName,
      lastName,
      phone,
      email,
      company,
      jobTitle,
      address,
      city,
      state,
      country,
      zip,
      notes,
      birthday,
      tags,
      isPublic,
      removePhoto,
    } = req.body;

    contact.firstName = firstName;
    contact.lastName = lastName;
    contact.phone = phone;
    contact.email = email;
    contact.company = company;
    contact.jobTitle = jobTitle;
    contact.address = address;
    contact.city = city;
    contact.state = state;
    contact.country = country;
    contact.zip = zip;
    contact.notes = notes;
    contact.birthday = birthday ? new Date(birthday) : undefined;
    contact.tags = parseTagsToArray(tags);
    contact.isPublic = !!isPublic;
    contact.lastUpdatedAt = new Date();

    const currentPhotoRelPath = contact.photoPath ? contact.photoPath.replace('/uploads/', '') : null;

    if (removePhoto && currentPhotoRelPath) {
      try {
        fs.unlinkSync(path.join(uploadsDir, currentPhotoRelPath));
      } catch (_) {}
      contact.photoPath = undefined;
    }

    if (req.file) {
      if (currentPhotoRelPath) {
        try {
          fs.unlinkSync(path.join(uploadsDir, currentPhotoRelPath));
        } catch (_) {}
      }
      contact.photoPath = `/uploads/${req.file.filename}`;
    }

    await contact.save();
    res.redirect(`/contacts/${contact._id}`);
  } catch (err) {
    next(err);
  }
});

// Delete contact
router.post('/contacts/:id/delete', async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) return res.status(404).send('Not found');

    if (contact.photoPath) {
      const rel = contact.photoPath.replace('/uploads/', '');
      try {
        fs.unlinkSync(path.join(uploadsDir, rel));
      } catch (_) {}
    }

    await Contact.deleteOne({ _id: contact._id });
    res.redirect('/contacts');
  } catch (err) {
    next(err);
  }
});

// Toggle favorite
router.post('/contacts/:id/favorite', async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) return res.status(404).send('Not found');
    contact.isFavorite = !contact.isFavorite;
    await contact.save();
    res.redirect('back');
  } catch (err) {
    next(err);
  }
});

// Toggle blacklist
router.post('/contacts/:id/blacklist', async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) return res.status(404).send('Not found');
    contact.isBlacklisted = !contact.isBlacklisted;
    await contact.save();
    res.redirect('back');
  } catch (err) {
    next(err);
  }
});

// Toggle public visibility
router.post('/contacts/:id/public', async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) return res.status(404).send('Not found');
    contact.isPublic = !contact.isPublic;
    await contact.save();
    res.redirect('back');
  } catch (err) {
    next(err);
  }
});

// Toggle verified
router.post('/contacts/:id/verify', async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) return res.status(404).send('Not found');
    contact.verified = !contact.verified;
    await contact.save();
    res.redirect('back');
  } catch (err) {
    next(err);
  }
});

// Report spam
router.post('/contacts/:id/spam', async (req, res, next) => {
  try {
    const { category, comment } = req.body;
    const contact = await Contact.findById(req.params.id);
    if (!contact) return res.status(404).send('Not found');

    contact.spamReports.push({ category: category || 'Other', comment });
    const count = contact.spamReports.length;
    contact.spamScore = Math.min(100, count * 20);
    await contact.save();

    res.redirect(`/contacts/${contact._id}`);
  } catch (err) {
    next(err);
  }
});

// Export CSV
router.get('/contacts/export/csv', async (req, res, next) => {
  try {
    const contacts = await Contact.find().lean();
    const records = contacts.map((c) => ({
      firstName: c.firstName || '',
      lastName: c.lastName || '',
      phone: c.phone || '',
      email: c.email || '',
      company: c.company || '',
      jobTitle: c.jobTitle || '',
      address: c.address || '',
      city: c.city || '',
      state: c.state || '',
      country: c.country || '',
      zip: c.zip || '',
      notes: c.notes || '',
      birthday: c.birthday ? new Date(c.birthday).toISOString().slice(0, 10) : '',
      tags: (c.tags || []).join(', '),
      isFavorite: c.isFavorite ? '1' : '0',
      isBlacklisted: c.isBlacklisted ? '1' : '0',
      verified: c.verified ? '1' : '0',
      isPublic: c.isPublic ? '1' : '0',
    }));

    const csv = stringify(records, { header: true });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="contacts.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

// Export JSON
router.get('/contacts/export/json', async (req, res, next) => {
  try {
    const contacts = await Contact.find().lean();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="contacts.json"');
    res.send(JSON.stringify(contacts, null, 2));
  } catch (err) {
    next(err);
  }
});

// Export vCard for a single contact
router.get('/contacts/:id/vcard', async (req, res, next) => {
  try {
    const c = await Contact.findById(req.params.id).lean();
    if (!c) return res.status(404).send('Not found');
    const vCard = vCardsJS();
    vCard.firstName = c.firstName || '';
    vCard.lastName = c.lastName || '';
    vCard.cellPhone = c.phone || '';
    vCard.email = c.email || '';
    vCard.organization = c.company || '';
    vCard.title = c.jobTitle || '';
    vCard.note = c.notes || '';
    vCard.homeAddress.label = 'Address';
    vCard.homeAddress.street = c.address || '';
    vCard.homeAddress.city = c.city || '';
    vCard.homeAddress.stateProvince = c.state || '';
    vCard.homeAddress.postalCode = c.zip || '';
    vCard.homeAddress.countryRegion = c.country || '';

    const filename = `${sanitizeFilename(`${c.firstName || ''}_${c.lastName || ''}`)}.vcf`;
    res.setHeader('Content-Type', 'text/vcard');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(vCard.getFormattedString());
  } catch (err) {
    next(err);
  }
});

// Import page
router.get('/contacts/import', (req, res) => {
  res.render('contacts/import', { title: 'Import / Export' });
});

// Import handler
router.post('/contacts/import', importUpload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).send('No file uploaded');
    const mime = req.file.mimetype;
    const text = req.file.buffer.toString('utf-8');

    let rows = [];
    if (mime.includes('json') || req.file.originalname.endsWith('.json')) {
      const data = JSON.parse(text);
      if (!Array.isArray(data)) return res.status(400).send('JSON must be an array');
      rows = data;
    } else {
      // Parse CSV
      rows = parse(text, { columns: true, skip_empty_lines: true });
    }

    const docs = rows.map((r) => ({
      firstName: r.firstName || r.first_name || r.FirstName || '',
      lastName: r.lastName || r.last_name || r.LastName || '',
      phone: r.phone || r.Phone || r.mobile || r.Mobile || '',
      email: r.email || r.Email || '',
      company: r.company || r.Company || '',
      jobTitle: r.jobTitle || r.JobTitle || '',
      address: r.address || r.Address || '',
      city: r.city || r.City || '',
      state: r.state || r.State || '',
      country: r.country || r.Country || '',
      zip: r.zip || r.Zip || '',
      notes: r.notes || r.Notes || '',
      birthday: r.birthday ? new Date(r.birthday) : undefined,
      tags: parseTagsToArray(r.tags || r.Tags),
      isFavorite: r.isFavorite === '1' || r.isFavorite === true || r.favorite === '1',
      isBlacklisted: r.isBlacklisted === '1' || r.isBlacklisted === true || r.blacklist === '1',
      verified: r.verified === '1' || r.verified === true,
      isPublic: r.isPublic === '1' || r.isPublic === true,
      lastUpdatedAt: new Date(),
    }));

    // Filter out empty rows without at least a name or phone/email
    const filtered = docs.filter((d) => (d.firstName || d.lastName || d.phone || d.email));
    if (!filtered.length) return res.redirect('/contacts');

    await Contact.insertMany(filtered, { ordered: false });
    res.redirect('/contacts');
  } catch (err) {
    next(err);
  }
});

// Dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const contacts = await Contact.find().lean();

    // Tags distribution
    const tagCounts = {};
    contacts.forEach((c) => (c.tags || []).forEach((t) => { tagCounts[t] = (tagCounts[t] || 0) + 1; }));

    // City distribution (top 10)
    const cityCounts = {};
    contacts.forEach((c) => { if (c.city) cityCounts[c.city] = (cityCounts[c.city] || 0) + 1; });
    const cityTop = Object.entries(cityCounts).sort((a,b) => b[1]-a[1]).slice(0, 10);

    // Birthdays by month
    const bdayByMonth = Array(12).fill(0);
    contacts.forEach((c) => {
      if (c.birthday) bdayByMonth[new Date(c.birthday).getMonth()] += 1;
    });

    res.render('dashboard', {
      title: 'Dashboard',
      tagCounts,
      cityTop,
      bdayByMonth,
      total: contacts.length,
    });
  } catch (err) {
    next(err);
  }
});

// Network visualization
router.get('/network', (req, res) => {
  res.render('network', { title: 'Relationship Network' });
});

router.get('/network/data', async (req, res, next) => {
  try {
    const contacts = await Contact.find().lean();
    const nodes = contacts.map((c) => ({ id: String(c._id), label: [c.firstName, c.lastName].filter(Boolean).join(' ') || c.phone || c.email || 'Unknown' }));

    const tagMap = new Map();
    contacts.forEach((c) => {
      (c.tags || []).forEach((t) => {
        if (!tagMap.has(t)) tagMap.set(t, []);
        tagMap.get(t).push(String(c._id));
      });
    });

    const links = [];
    for (const [tag, ids] of tagMap.entries()) {
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          links.push({ source: ids[i], target: ids[j], tag });
        }
      }
    }

    res.json({ nodes, links });
  } catch (err) {
    next(err);
  }
});

// Public directory
router.get('/directory', async (req, res, next) => {
  try {
    const contacts = await Contact.find({ isPublic: true }).lean();
    res.render('contacts/index', { title: 'Public Directory', contacts, contactsForClient: contacts });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
