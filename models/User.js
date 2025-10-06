const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  
  // Gamification
  badges: [{
    name: {
      type: String,
      enum: [
        'Connector',      // 100+ contacts
        'Socializer',     // Remembered 10 birthdays
        'Organizer',      // 10+ tags used
        'Networker',      // 50+ contacts
        'Early Adopter',  // First 100 users
        'Power User',     // 500+ contacts
        'Community Hero'  // 10+ spam reports
      ]
    },
    earnedAt: {
      type: Date,
      default: Date.now
    },
    description: String
  }],
  
  statistics: {
    totalContacts: {
      type: Number,
      default: 0
    },
    favoriteContacts: {
      type: Number,
      default: 0
    },
    birthdaysRemembered: {
      type: Number,
      default: 0
    },
    spamReportsSubmitted: {
      type: Number,
      default: 0
    }
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Method to check and award badges
userSchema.methods.checkBadges = function() {
  const badgeConditions = {
    'Networker': this.statistics.totalContacts >= 50,
    'Connector': this.statistics.totalContacts >= 100,
    'Power User': this.statistics.totalContacts >= 500,
    'Socializer': this.statistics.birthdaysRemembered >= 10,
    'Community Hero': this.statistics.spamReportsSubmitted >= 10
  };
  
  for (const [badgeName, condition] of Object.entries(badgeConditions)) {
    if (condition && !this.badges.some(b => b.name === badgeName)) {
      this.badges.push({
        name: badgeName,
        description: getBadgeDescription(badgeName)
      });
    }
  }
};

function getBadgeDescription(badgeName) {
  const descriptions = {
    'Connector': '100+ contacts in your network',
    'Socializer': 'Remembered 10 birthdays',
    'Organizer': 'Master of organization with 10+ tags',
    'Networker': '50+ contacts and growing',
    'Early Adopter': 'One of the first 100 users',
    'Power User': 'Impressive 500+ contacts',
    'Community Hero': 'Helped report 10+ spam contacts'
  };
  return descriptions[badgeName] || '';
}

module.exports = mongoose.model('User', userSchema);
