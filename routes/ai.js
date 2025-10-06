const express = require('express');
const Contact = require('../models/contact');

const router = express.Router();

// AI Insights endpoint
router.get('/contacts/:id/ai-insights', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    // Generate AI insights based on contact data
    const insights = await generateContactInsights(contact);
    
    res.json(insights);
  } catch (error) {
    console.error('AI Insights error:', error);
    res.status(500).json({ error: 'Failed to generate insights' });
  }
});

// Duplicate detection endpoint
router.get('/contacts/duplicates', async (req, res) => {
  try {
    const duplicates = await detectDuplicateContacts();
    res.json(duplicates);
  } catch (error) {
    console.error('Duplicate detection error:', error);
    res.status(500).json({ error: 'Failed to detect duplicates' });
  }
});

// Spam prediction endpoint
router.post('/contacts/spam-prediction', async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    const prediction = await predictSpamRisk(phoneNumber);
    res.json(prediction);
  } catch (error) {
    console.error('Spam prediction error:', error);
    res.status(500).json({ error: 'Failed to predict spam risk' });
  }
});

// Contact recommendations endpoint
router.get('/contacts/:id/recommendations', async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    const recommendations = await generateContactRecommendations(contact);
    res.json(recommendations);
  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
});

// Birthday reminders endpoint
router.get('/contacts/birthdays/today', async (req, res) => {
  try {
    const todaysBirthdays = await Contact.findUpcomingBirthdays(1);
    res.json(todaysBirthdays);
  } catch (error) {
    console.error('Birthday check error:', error);
    res.status(500).json({ error: 'Failed to check birthdays' });
  }
});

// Due reminders endpoint
router.get('/contacts/reminders/due', async (req, res) => {
  try {
    const now = new Date();
    const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
    
    const contactsWithReminders = await Contact.find({
      'reminders.date': {
        $gte: now,
        $lte: oneHourFromNow
      },
      'reminders.isActive': true
    }).select('firstName lastName reminders');

    const dueReminders = [];
    contactsWithReminders.forEach(contact => {
      contact.reminders.forEach(reminder => {
        if (reminder.date >= now && reminder.date <= oneHourFromNow && reminder.isActive) {
          dueReminders.push({
            contactId: contact._id,
            contactName: `${contact.firstName} ${contact.lastName}`,
            message: reminder.message || `Reminder for ${contact.firstName} ${contact.lastName}`,
            date: reminder.date,
            type: reminder.type
          });
        }
      });
    });

    res.json(dueReminders);
  } catch (error) {
    console.error('Reminders check error:', error);
    res.status(500).json({ error: 'Failed to check reminders' });
  }
});

// AI Helper Functions

async function generateContactInsights(contact) {
  const insights = {
    relationship: 'unknown',
    importance: 5,
    suggestedTags: [],
    duplicateSuggestions: [],
    engagementPattern: 'normal',
    recommendations: []
  };

  try {
    // Analyze relationship based on groups and tags
    if (contact.groups.includes('family')) {
      insights.relationship = 'family';
      insights.importance = 9;
    } else if (contact.groups.includes('work')) {
      insights.relationship = 'professional';
      insights.importance = 7;
    } else if (contact.groups.includes('friends')) {
      insights.relationship = 'personal';
      insights.importance = 6;
    }

    // Suggest tags based on company and job title
    if (contact.company) {
      insights.suggestedTags.push('business');
      if (contact.company.toLowerCase().includes('tech')) {
        insights.suggestedTags.push('technology');
      }
    }

    if (contact.jobTitle) {
      const jobLower = contact.jobTitle.toLowerCase();
      if (jobLower.includes('manager') || jobLower.includes('director')) {
        insights.suggestedTags.push('leadership');
      }
      if (jobLower.includes('developer') || jobLower.includes('engineer')) {
        insights.suggestedTags.push('technical');
      }
    }

    // Analyze engagement pattern
    if (contact.contactFrequency > 10) {
      insights.engagementPattern = 'high';
      insights.importance = Math.min(10, insights.importance + 1);
    } else if (contact.contactFrequency < 2) {
      insights.engagementPattern = 'low';
    }

    // Check for potential duplicates
    const potentialDuplicates = await Contact.find({
      _id: { $ne: contact._id },
      $or: [
        { 
          firstName: { $regex: new RegExp(contact.firstName, 'i') },
          lastName: { $regex: new RegExp(contact.lastName, 'i') }
        },
        { 'phoneNumbers.number': { $in: contact.phoneNumbers.map(p => p.number) } },
        { 'emails.address': { $in: contact.emails.map(e => e.address) } }
      ]
    }).limit(3);

    insights.duplicateSuggestions = potentialDuplicates.map(dup => ({
      id: dup._id,
      name: `${dup.firstName} ${dup.lastName}`,
      similarity: calculateSimilarity(contact, dup)
    }));

    // Generate recommendations
    if (contact.birthday && !contact.reminders.some(r => r.type === 'birthday')) {
      insights.recommendations.push({
        type: 'reminder',
        message: 'Add a birthday reminder for this contact'
      });
    }

    if (contact.groups.length === 0) {
      insights.recommendations.push({
        type: 'organization',
        message: 'Consider adding this contact to a group'
      });
    }

    if (!contact.profilePhoto) {
      insights.recommendations.push({
        type: 'enhancement',
        message: 'Add a profile photo to make this contact more recognizable'
      });
    }

  } catch (error) {
    console.error('Error generating insights:', error);
  }

  return insights;
}

async function detectDuplicateContacts() {
  try {
    const contacts = await Contact.find().lean();
    const duplicates = [];
    const processed = new Set();

    for (let i = 0; i < contacts.length; i++) {
      if (processed.has(contacts[i]._id.toString())) continue;

      const similar = [];
      for (let j = i + 1; j < contacts.length; j++) {
        if (processed.has(contacts[j]._id.toString())) continue;

        const similarity = calculateSimilarity(contacts[i], contacts[j]);
        if (similarity > 0.7) {
          similar.push({
            contact: contacts[j],
            similarity: similarity
          });
          processed.add(contacts[j]._id.toString());
        }
      }

      if (similar.length > 0) {
        duplicates.push({
          primary: contacts[i],
          duplicates: similar
        });
        processed.add(contacts[i]._id.toString());
      }
    }

    return duplicates;
  } catch (error) {
    console.error('Error detecting duplicates:', error);
    return [];
  }
}

function calculateSimilarity(contact1, contact2) {
  let score = 0;
  let factors = 0;

  // Name similarity
  const name1 = `${contact1.firstName} ${contact1.lastName}`.toLowerCase();
  const name2 = `${contact2.firstName} ${contact2.lastName}`.toLowerCase();
  if (name1 === name2) {
    score += 0.4;
  } else if (levenshteinDistance(name1, name2) <= 2) {
    score += 0.2;
  }
  factors++;

  // Phone number similarity
  const phones1 = contact1.phoneNumbers?.map(p => p.number.replace(/\D/g, '')) || [];
  const phones2 = contact2.phoneNumbers?.map(p => p.number.replace(/\D/g, '')) || [];
  const phoneMatch = phones1.some(p1 => phones2.some(p2 => p1 === p2));
  if (phoneMatch) score += 0.3;
  factors++;

  // Email similarity
  const emails1 = contact1.emails?.map(e => e.address.toLowerCase()) || [];
  const emails2 = contact2.emails?.map(e => e.address.toLowerCase()) || [];
  const emailMatch = emails1.some(e1 => emails2.some(e2 => e1 === e2));
  if (emailMatch) score += 0.3;
  factors++;

  return score;
}

function levenshteinDistance(str1, str2) {
  const matrix = [];
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[str2.length][str1.length];
}

async function predictSpamRisk(phoneNumber) {
  try {
    // Simple rule-based spam detection
    // In a real implementation, this would use ML models or external APIs
    
    const cleanNumber = phoneNumber.replace(/\D/g, '');
    let spamScore = 0;
    let reasons = [];

    // Check against known spam patterns
    const spamPatterns = [
      /^1?800/, // Toll-free numbers
      /^1?888/, // Toll-free numbers
      /^1?877/, // Toll-free numbers
      /^1?866/, // Toll-free numbers
    ];

    spamPatterns.forEach(pattern => {
      if (pattern.test(cleanNumber)) {
        spamScore += 30;
        reasons.push('Toll-free number pattern');
      }
    });

    // Check if number has been reported as spam
    const spamReports = await Contact.countDocuments({
      'phoneNumbers.number': phoneNumber,
      spamScore: { $gt: 50 }
    });

    if (spamReports > 0) {
      spamScore += 40;
      reasons.push('Previously reported as spam');
    }

    // Check for sequential or repeated digits (common in spam)
    if (/(\d)\1{4,}/.test(cleanNumber)) {
      spamScore += 20;
      reasons.push('Repeated digit pattern');
    }

    // Random number patterns
    if (cleanNumber.length === 10 && /^[0-9]{10}$/.test(cleanNumber)) {
      const digits = cleanNumber.split('').map(Number);
      const isSequential = digits.every((digit, i) => i === 0 || digit === digits[i-1] + 1);
      if (isSequential) {
        spamScore += 25;
        reasons.push('Sequential number pattern');
      }
    }

    return {
      phoneNumber,
      isSpam: spamScore > 50,
      spamScore: Math.min(100, spamScore),
      confidence: Math.min(100, spamScore) / 100,
      reasons
    };

  } catch (error) {
    console.error('Error predicting spam:', error);
    return {
      phoneNumber,
      isSpam: false,
      spamScore: 0,
      confidence: 0,
      reasons: ['Error in prediction']
    };
  }
}

async function generateContactRecommendations(contact) {
  try {
    const recommendations = [];

    // Find contacts with similar attributes
    const similarContacts = await Contact.find({
      _id: { $ne: contact._id },
      $or: [
        { company: contact.company },
        { groups: { $in: contact.groups } },
        { tags: { $in: contact.tags } }
      ]
    }).limit(5);

    if (similarContacts.length > 0) {
      recommendations.push({
        type: 'similar_contacts',
        title: 'Similar Contacts',
        contacts: similarContacts.map(c => ({
          id: c._id,
          name: `${c.firstName} ${c.lastName}`,
          company: c.company,
          commonGroups: c.groups.filter(g => contact.groups.includes(g))
        }))
      });
    }

    // Suggest missing information
    const suggestions = [];
    if (!contact.birthday) suggestions.push('Add birthday');
    if (!contact.company) suggestions.push('Add company information');
    if (!contact.profilePhoto) suggestions.push('Add profile photo');
    if (contact.addresses.length === 0) suggestions.push('Add address');

    if (suggestions.length > 0) {
      recommendations.push({
        type: 'missing_info',
        title: 'Complete Profile',
        suggestions
      });
    }

    // Engagement recommendations
    if (contact.contactFrequency === 0) {
      recommendations.push({
        type: 'engagement',
        title: 'Stay Connected',
        message: 'This contact hasn\'t been contacted recently. Consider reaching out!'
      });
    }

    return recommendations;
  } catch (error) {
    console.error('Error generating recommendations:', error);
    return [];
  }
}

module.exports = router;