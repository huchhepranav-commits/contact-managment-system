const mongoose = require('mongoose');
const Contact = require('../models/contact');
require('dotenv').config();

// Sample contact data
const sampleContacts = [
  {
    firstName: 'John',
    lastName: 'Doe',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 123-4567',
      isPrimary: true
    }],
    emails: [{
      type: 'personal',
      address: 'john.doe@email.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'home',
      street: '123 Main Street',
      city: 'New York',
      state: 'NY',
      zipCode: '10001',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Tech Solutions Inc.',
    jobTitle: 'Software Engineer',
    department: 'Engineering',
    birthday: new Date('1990-05-15'),
    groups: ['work', 'friends'],
    tags: ['colleague', 'javascript', 'developer'],
    notes: 'Great developer and team player. Loves working with React and Node.js.',
    isFavorite: true,
    trustScore: 85,
    visibility: 'contacts'
  },
  {
    firstName: 'Sarah',
    lastName: 'Johnson',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 987-6543',
      isPrimary: true
    }],
    emails: [{
      type: 'work',
      address: 'sarah.johnson@company.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'work',
      street: '456 Business Ave',
      city: 'San Francisco',
      state: 'CA',
      zipCode: '94102',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Marketing Pro',
    jobTitle: 'Marketing Manager',
    department: 'Marketing',
    birthday: new Date('1988-09-22'),
    groups: ['work', 'business'],
    tags: ['marketing', 'strategy', 'creative'],
    notes: 'Excellent marketing strategist with great creative vision.',
    trustScore: 92,
    visibility: 'public'
  },
  {
    firstName: 'Michael',
    lastName: 'Brown',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 456-7890',
      isPrimary: true
    }],
    emails: [{
      type: 'personal',
      address: 'mike.brown@gmail.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'home',
      street: '789 Oak Street',
      city: 'Chicago',
      state: 'IL',
      zipCode: '60601',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Design Studio',
    jobTitle: 'UX Designer',
    department: 'Design',
    birthday: new Date('1992-03-10'),
    groups: ['friends', 'work'],
    tags: ['design', 'ux', 'creative'],
    notes: 'Talented UX designer with an eye for detail.',
    isFavorite: true,
    trustScore: 88,
    visibility: 'contacts'
  },
  {
    firstName: 'Emily',
    lastName: 'Davis',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 321-0987',
      isPrimary: true
    }],
    emails: [{
      type: 'personal',
      address: 'emily.davis@email.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'home',
      street: '321 Pine Street',
      city: 'Seattle',
      state: 'WA',
      zipCode: '98101',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Data Analytics Corp',
    jobTitle: 'Data Scientist',
    department: 'Analytics',
    birthday: new Date('1991-11-08'),
    groups: ['work', 'friends'],
    tags: ['data', 'analytics', 'python'],
    notes: 'Brilliant data scientist specializing in machine learning.',
    trustScore: 90,
    visibility: 'contacts'
  },
  {
    firstName: 'David',
    lastName: 'Wilson',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 654-3210',
      isPrimary: true
    }],
    emails: [{
      type: 'work',
      address: 'david.wilson@startup.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'work',
      street: '987 Startup Blvd',
      city: 'Austin',
      state: 'TX',
      zipCode: '73301',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Innovation Startup',
    jobTitle: 'CEO',
    department: 'Executive',
    birthday: new Date('1985-07-20'),
    groups: ['business', 'work'],
    tags: ['entrepreneur', 'startup', 'leadership'],
    notes: 'Visionary entrepreneur with multiple successful startups.',
    isFavorite: true,
    trustScore: 95,
    visibility: 'public'
  },
  {
    firstName: 'Lisa',
    lastName: 'Anderson',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 789-0123',
      isPrimary: true
    }],
    emails: [{
      type: 'personal',
      address: 'lisa.anderson@email.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'home',
      street: '654 Maple Avenue',
      city: 'Boston',
      state: 'MA',
      zipCode: '02101',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Healthcare Solutions',
    jobTitle: 'Nurse Practitioner',
    department: 'Medical',
    birthday: new Date('1987-12-03'),
    groups: ['family', 'emergency'],
    tags: ['healthcare', 'medical', 'caring'],
    notes: 'Dedicated healthcare professional and family friend.',
    isEmergencyContact: true,
    trustScore: 98,
    visibility: 'private'
  },
  {
    firstName: 'Robert',
    lastName: 'Garcia',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 147-2580',
      isPrimary: true
    }],
    emails: [{
      type: 'work',
      address: 'robert.garcia@law.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'work',
      street: '147 Legal Street',
      city: 'Los Angeles',
      state: 'CA',
      zipCode: '90001',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Garcia & Associates',
    jobTitle: 'Attorney',
    department: 'Legal',
    birthday: new Date('1983-04-18'),
    groups: ['business', 'other'],
    tags: ['lawyer', 'legal', 'professional'],
    notes: 'Experienced attorney specializing in business law.',
    trustScore: 87,
    visibility: 'contacts'
  },
  {
    firstName: 'Jennifer',
    lastName: 'Martinez',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 258-1470',
      isPrimary: true
    }],
    emails: [{
      type: 'personal',
      address: 'jennifer.martinez@email.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'home',
      street: '258 Rose Street',
      city: 'Miami',
      state: 'FL',
      zipCode: '33101',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Creative Agency',
    jobTitle: 'Art Director',
    department: 'Creative',
    birthday: new Date('1989-08-25'),
    groups: ['friends', 'work'],
    tags: ['creative', 'art', 'design'],
    notes: 'Talented art director with amazing creative vision.',
    isFavorite: true,
    trustScore: 91,
    visibility: 'contacts'
  },
  {
    firstName: 'William',
    lastName: 'Taylor',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 369-2580',
      isPrimary: true
    }],
    emails: [{
      type: 'work',
      address: 'william.taylor@finance.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'work',
      street: '369 Wall Street',
      city: 'New York',
      state: 'NY',
      zipCode: '10005',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Financial Services Inc.',
    jobTitle: 'Financial Advisor',
    department: 'Finance',
    birthday: new Date('1986-01-12'),
    groups: ['business', 'other'],
    tags: ['finance', 'investment', 'advisor'],
    notes: 'Knowledgeable financial advisor with great track record.',
    trustScore: 89,
    visibility: 'contacts'
  },
  {
    firstName: 'Amanda',
    lastName: 'White',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 741-8520',
      isPrimary: true
    }],
    emails: [{
      type: 'personal',
      address: 'amanda.white@email.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'home',
      street: '741 Sunset Drive',
      city: 'Denver',
      state: 'CO',
      zipCode: '80201',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Education First',
    jobTitle: 'Teacher',
    department: 'Education',
    birthday: new Date('1990-06-30'),
    groups: ['friends', 'family'],
    tags: ['teacher', 'education', 'caring'],
    notes: 'Passionate teacher who loves working with children.',
    trustScore: 94,
    visibility: 'private'
  },
  {
    firstName: 'James',
    lastName: 'Thompson',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 852-9630',
      isPrimary: true
    }],
    emails: [{
      type: 'work',
      address: 'james.thompson@consulting.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'work',
      street: '852 Business Park',
      city: 'Atlanta',
      state: 'GA',
      zipCode: '30301',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Strategic Consulting',
    jobTitle: 'Senior Consultant',
    department: 'Consulting',
    birthday: new Date('1984-10-14'),
    groups: ['work', 'business'],
    tags: ['consultant', 'strategy', 'business'],
    notes: 'Experienced consultant with expertise in business strategy.',
    trustScore: 86,
    visibility: 'contacts'
  },
  {
    firstName: 'Michelle',
    lastName: 'Lee',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 963-7410',
      isPrimary: true
    }],
    emails: [{
      type: 'personal',
      address: 'michelle.lee@email.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'home',
      street: '963 Garden Street',
      city: 'Portland',
      state: 'OR',
      zipCode: '97201',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Green Energy Co.',
    jobTitle: 'Environmental Engineer',
    department: 'Engineering',
    birthday: new Date('1993-02-28'),
    groups: ['work', 'friends'],
    tags: ['environment', 'engineering', 'sustainability'],
    notes: 'Dedicated environmental engineer working on sustainability projects.',
    isFavorite: true,
    trustScore: 93,
    visibility: 'contacts'
  },
  {
    firstName: 'Christopher',
    lastName: 'Clark',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 159-7530',
      isPrimary: true
    }],
    emails: [{
      type: 'work',
      address: 'chris.clark@media.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'work',
      street: '159 Media Plaza',
      city: 'Nashville',
      state: 'TN',
      zipCode: '37201',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Media Productions',
    jobTitle: 'Video Producer',
    department: 'Production',
    birthday: new Date('1988-09-05'),
    groups: ['work', 'friends'],
    tags: ['media', 'video', 'creative'],
    notes: 'Creative video producer with award-winning content.',
    trustScore: 88,
    visibility: 'contacts'
  },
  {
    firstName: 'Nicole',
    lastName: 'Rodriguez',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 357-1590',
      isPrimary: true
    }],
    emails: [{
      type: 'personal',
      address: 'nicole.rodriguez@email.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'home',
      street: '357 Harmony Lane',
      city: 'Phoenix',
      state: 'AZ',
      zipCode: '85001',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Wellness Center',
    jobTitle: 'Yoga Instructor',
    department: 'Wellness',
    birthday: new Date('1991-04-17'),
    groups: ['friends', 'other'],
    tags: ['yoga', 'wellness', 'health'],
    notes: 'Inspiring yoga instructor promoting wellness and mindfulness.',
    trustScore: 92,
    visibility: 'private'
  },
  {
    firstName: 'Daniel',
    lastName: 'Lewis',
    phoneNumbers: [{
      type: 'mobile',
      number: '+1 (555) 246-8135',
      isPrimary: true
    }],
    emails: [{
      type: 'work',
      address: 'daniel.lewis@restaurant.com',
      isPrimary: true
    }],
    addresses: [{
      type: 'work',
      street: '246 Culinary Street',
      city: 'New Orleans',
      state: 'LA',
      zipCode: '70112',
      country: 'USA',
      isPrimary: true
    }],
    company: 'Fine Dining Restaurant',
    jobTitle: 'Executive Chef',
    department: 'Culinary',
    birthday: new Date('1987-11-23'),
    groups: ['friends', 'business'],
    tags: ['chef', 'culinary', 'food'],
    notes: 'Talented executive chef known for innovative cuisine.',
    trustScore: 90,
    visibility: 'contacts'
  }
];

// Connect to MongoDB and seed data
async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/contact-manager', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');

    // Clear existing contacts
    await Contact.deleteMany({});
    console.log('🗑️  Cleared existing contacts');

    // Insert sample contacts
    const insertedContacts = await Contact.insertMany(sampleContacts);
    console.log(`✅ Inserted ${insertedContacts.length} sample contacts`);

    // Display summary
    console.log('\n📊 Sample Data Summary:');
    console.log(`Total Contacts: ${insertedContacts.length}`);
    
    const groupCounts = {};
    insertedContacts.forEach(contact => {
      contact.groups.forEach(group => {
        groupCounts[group] = (groupCounts[group] || 0) + 1;
      });
    });
    
    console.log('Group Distribution:');
    Object.entries(groupCounts).forEach(([group, count]) => {
      console.log(`  ${group}: ${count}`);
    });
    
    const favoritesCount = insertedContacts.filter(c => c.isFavorite).length;
    const emergencyCount = insertedContacts.filter(c => c.isEmergencyContact).length;
    
    console.log(`Favorites: ${favoritesCount}`);
    console.log(`Emergency Contacts: ${emergencyCount}`);
    
    console.log('\n🎉 Database seeded successfully!');
    console.log('You can now start the application with: npm start');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    // Close the connection
    await mongoose.connection.close();
    console.log('📡 Database connection closed');
    process.exit(0);
  }
}

// Run the seeder
if (require.main === module) {
  seedDatabase();
}

module.exports = { sampleContacts, seedDatabase };