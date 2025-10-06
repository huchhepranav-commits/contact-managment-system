const express = require('express');
const router = express.Router();
const Contact = require('../models/Contact');

// Get analytics data as JSON
router.get('/data', async (req, res) => {
  try {
    const contacts = await Contact.find({});
    
    // Tag distribution
    const tagData = {};
    contacts.forEach(contact => {
      contact.tags.forEach(tag => {
        tagData[tag] = (tagData[tag] || 0) + 1;
      });
    });
    
    // City distribution
    const cityData = {};
    contacts.forEach(contact => {
      if (contact.address && contact.address.city) {
        cityData[contact.address.city] = (cityData[contact.address.city] || 0) + 1;
      }
    });
    
    // Monthly growth
    const monthlyData = {};
    contacts.forEach(contact => {
      const month = new Date(contact.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
      monthlyData[month] = (monthlyData[month] || 0) + 1;
    });
    
    // Health score distribution
    const healthScoreRanges = {
      '0-20': 0,
      '21-40': 0,
      '41-60': 0,
      '61-80': 0,
      '81-100': 0
    };
    
    contacts.forEach(contact => {
      const score = contact.healthScore;
      if (score <= 20) healthScoreRanges['0-20']++;
      else if (score <= 40) healthScoreRanges['21-40']++;
      else if (score <= 60) healthScoreRanges['41-60']++;
      else if (score <= 80) healthScoreRanges['61-80']++;
      else healthScoreRanges['81-100']++;
    });
    
    res.json({
      tagData,
      cityData,
      monthlyData,
      healthScoreRanges,
      totalContacts: contacts.length
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching analytics data' });
  }
});

// Network graph view
router.get('/network', async (req, res) => {
  try {
    const contacts = await Contact.find({}).select('firstName lastName tags company address.city isFavorite isVerified');
    
    res.render('analytics/network', {
      title: 'Relationship Network',
      contacts: contacts.map(c => c.toObject())
    });
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error loading network graph');
    res.redirect('/dashboard');
  }
});

// Get network graph data
router.get('/network/data', async (req, res) => {
  try {
    const contacts = await Contact.find({}).select('firstName lastName tags company address.city isFavorite isVerified healthScore');
    
    // Build nodes and links for D3.js
    const nodes = contacts.map(contact => ({
      id: contact._id.toString(),
      name: `${contact.firstName} ${contact.lastName || ''}`.trim(),
      group: contact.tags[0] || 'Other',
      company: contact.company,
      city: contact.address?.city,
      isFavorite: contact.isFavorite,
      isVerified: contact.isVerified,
      healthScore: contact.healthScore
    }));
    
    // Create links based on shared tags, company, or city
    const links = [];
    for (let i = 0; i < contacts.length; i++) {
      for (let j = i + 1; j < contacts.length; j++) {
        const c1 = contacts[i];
        const c2 = contacts[j];
        
        // Check for shared attributes
        const sharedTags = c1.tags.filter(tag => c2.tags.includes(tag));
        const sameCompany = c1.company && c2.company && c1.company === c2.company;
        const sameCity = c1.address?.city && c2.address?.city && c1.address.city === c2.address.city;
        
        if (sharedTags.length > 0 || sameCompany || sameCity) {
          links.push({
            source: c1._id.toString(),
            target: c2._id.toString(),
            value: sharedTags.length + (sameCompany ? 2 : 0) + (sameCity ? 1 : 0),
            type: sameCompany ? 'company' : (sharedTags.length > 0 ? 'tag' : 'city')
          });
        }
      }
    }
    
    res.json({ nodes, links });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching network data' });
  }
});

module.exports = router;
