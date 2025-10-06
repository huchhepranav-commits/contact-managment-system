const express = require('express');
const router = express.Router();
const Contact = require('../models/Contact');
const Papa = require('papaparse');
const multer = require('multer');
const upload = multer({ dest: 'uploads/temp/' });

// Export page
router.get('/', (req, res) => {
  res.render('export/index', { title: 'Import/Export Contacts' });
});

// Export to CSV
router.get('/csv', async (req, res) => {
  try {
    const contacts = await Contact.find({});
    
    const csvData = contacts.map(contact => ({
      'First Name': contact.firstName,
      'Last Name': contact.lastName || '',
      'Display Name': contact.displayName || '',
      'Phone': contact.getDecryptedPhone(),
      'Email': contact.getDecryptedEmail() || '',
      'Company': contact.company || '',
      'Job Title': contact.jobTitle || '',
      'Street': contact.address?.street || '',
      'City': contact.address?.city || '',
      'State': contact.address?.state || '',
      'Country': contact.address?.country || '',
      'Zip Code': contact.address?.zipCode || '',
      'Birthday': contact.birthday ? new Date(contact.birthday).toISOString().split('T')[0] : '',
      'Tags': contact.tags.join(', '),
      'Is Favorite': contact.isFavorite ? 'Yes' : 'No',
      'Is Verified': contact.isVerified ? 'Yes' : 'No',
      'Website': contact.website || '',
      'LinkedIn': contact.socialLinks?.linkedin || '',
      'Twitter': contact.socialLinks?.twitter || '',
      'Notes': contact.notes.map(n => n.content).join(' | ')
    }));
    
    const csv = Papa.unparse(csvData);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=contacts.csv');
    res.send(csv);
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error exporting contacts');
    res.redirect('/export');
  }
});

// Export to JSON
router.get('/json', async (req, res) => {
  try {
    const contacts = await Contact.find({});
    
    const jsonData = contacts.map(contact => {
      const c = contact.toObject();
      c.phone = contact.getDecryptedPhone();
      c.email = contact.getDecryptedEmail();
      return c;
    });
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=contacts.json');
    res.send(JSON.stringify(jsonData, null, 2));
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error exporting contacts');
    res.redirect('/export');
  }
});

// Export to vCard
router.get('/vcard', async (req, res) => {
  try {
    const contacts = await Contact.find({});
    
    let vcard = '';
    contacts.forEach(contact => {
      vcard += 'BEGIN:VCARD\n';
      vcard += 'VERSION:3.0\n';
      vcard += `FN:${contact.fullName}\n`;
      vcard += `N:${contact.lastName || ''};${contact.firstName};;;\n`;
      vcard += `TEL:${contact.getDecryptedPhone()}\n`;
      if (contact.email) {
        vcard += `EMAIL:${contact.getDecryptedEmail()}\n`;
      }
      if (contact.company) {
        vcard += `ORG:${contact.company}\n`;
      }
      if (contact.jobTitle) {
        vcard += `TITLE:${contact.jobTitle}\n`;
      }
      if (contact.address?.street) {
        vcard += `ADR:;;${contact.address.street};${contact.address.city || ''};${contact.address.state || ''};${contact.address.zipCode || ''};${contact.address.country || ''}\n`;
      }
      if (contact.birthday) {
        const bday = new Date(contact.birthday).toISOString().split('T')[0].replace(/-/g, '');
        vcard += `BDAY:${bday}\n`;
      }
      if (contact.website) {
        vcard += `URL:${contact.website}\n`;
      }
      vcard += 'END:VCARD\n';
    });
    
    res.setHeader('Content-Type', 'text/vcard');
    res.setHeader('Content-Disposition', 'attachment; filename=contacts.vcf');
    res.send(vcard);
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error exporting contacts');
    res.redirect('/export');
  }
});

// Import from CSV
router.post('/import/csv', upload.single('csvFile'), async (req, res) => {
  try {
    const fs = require('fs');
    const fileContent = fs.readFileSync(req.file.path, 'utf8');
    const parsed = Papa.parse(fileContent, { header: true });
    
    let imported = 0;
    let skipped = 0;
    
    for (const row of parsed.data) {
      if (!row['First Name'] || !row['Phone']) {
        skipped++;
        continue;
      }
      
      try {
        const contact = new Contact({
          firstName: row['First Name'],
          lastName: row['Last Name'],
          displayName: row['Display Name'],
          phone: row['Phone'],
          email: row['Email'],
          company: row['Company'],
          jobTitle: row['Job Title'],
          address: {
            street: row['Street'],
            city: row['City'],
            state: row['State'],
            country: row['Country'],
            zipCode: row['Zip Code']
          },
          birthday: row['Birthday'] ? new Date(row['Birthday']) : null,
          tags: row['Tags'] ? row['Tags'].split(',').map(t => t.trim()) : [],
          isFavorite: row['Is Favorite'] === 'Yes',
          isVerified: row['Is Verified'] === 'Yes',
          website: row['Website'],
          socialLinks: {
            linkedin: row['LinkedIn'],
            twitter: row['Twitter']
          },
          source: 'import'
        });
        
        await contact.save();
        imported++;
      } catch (err) {
        console.error('Error importing row:', err.message);
        skipped++;
      }
    }
    
    // Clean up uploaded file
    fs.unlinkSync(req.file.path);
    
    req.flash('success_msg', `Successfully imported ${imported} contacts. Skipped ${skipped} rows.`);
    res.redirect('/contacts');
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error importing contacts');
    res.redirect('/export');
  }
});

module.exports = router;
