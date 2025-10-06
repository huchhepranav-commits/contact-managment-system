const express = require('express');
const router = express.Router();
const Contact = require('../models/Contact');

router.get('/', async (req, res) => {
  try {
    const contacts = await Contact.find({});
    
    // Statistics
    const stats = {
      total: contacts.length,
      favorites: contacts.filter(c => c.isFavorite).length,
      verified: contacts.filter(c => c.isVerified).length,
      blacklisted: contacts.filter(c => c.isBlacklisted).length,
      withPhotos: contacts.filter(c => c.profilePhoto && !c.profilePhoto.includes('default')).length
    };
    
    // Tag distribution
    const tagDistribution = {};
    contacts.forEach(contact => {
      contact.tags.forEach(tag => {
        tagDistribution[tag] = (tagDistribution[tag] || 0) + 1;
      });
    });
    
    // City distribution
    const cityDistribution = {};
    contacts.forEach(contact => {
      if (contact.address && contact.address.city) {
        const city = contact.address.city;
        cityDistribution[city] = (cityDistribution[city] || 0) + 1;
      }
    });
    
    // Upcoming birthdays (next 30 days)
    const today = new Date();
    const upcomingBirthdays = contacts
      .filter(c => c.birthday)
      .map(contact => {
        const c = contact.toObject();
        c.phone = contact.getDecryptedPhone();
        c.email = contact.getDecryptedEmail();
        return c;
      })
      .filter(contact => {
        const bday = new Date(contact.birthday);
        const thisYearBday = new Date(today.getFullYear(), bday.getMonth(), bday.getDate());
        const daysUntil = Math.ceil((thisYearBday - today) / (1000 * 60 * 60 * 24));
        return daysUntil >= 0 && daysUntil <= 30;
      })
      .sort((a, b) => {
        const aBday = new Date(a.birthday);
        const bBday = new Date(b.birthday);
        const aDate = new Date(today.getFullYear(), aBday.getMonth(), aBday.getDate());
        const bDate = new Date(today.getFullYear(), bBday.getMonth(), bBday.getDate());
        return aDate - bDate;
      });
    
    // Health score distribution
    const healthScoreDistribution = {
      excellent: contacts.filter(c => c.healthScore >= 80).length,
      good: contacts.filter(c => c.healthScore >= 60 && c.healthScore < 80).length,
      average: contacts.filter(c => c.healthScore >= 40 && c.healthScore < 60).length,
      poor: contacts.filter(c => c.healthScore < 40).length
    };
    
    // Recent contacts (last 10)
    const recentContacts = contacts
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 10)
      .map(contact => {
        const c = contact.toObject();
        c.phone = contact.getDecryptedPhone();
        c.email = contact.getDecryptedEmail();
        return c;
      });
    
    res.render('dashboard', {
      title: 'Dashboard',
      stats,
      tagDistribution,
      cityDistribution,
      upcomingBirthdays,
      healthScoreDistribution,
      recentContacts
    });
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Error loading dashboard');
    res.redirect('/contacts');
  }
});

module.exports = router;
