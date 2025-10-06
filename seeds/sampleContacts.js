const mongoose = require('mongoose');
const Contact = require('../models/contact');
const User = require('../models/user');
require('dotenv').config();

// Sample contacts data
const sampleContacts = [
    {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890',
        company: 'TechCorp Inc.',
        jobTitle: 'Software Engineer',
        birthday: new Date('1990-05-15'),
        address: {
            street: '123 Main St',
            city: 'New York',
            state: 'NY',
            zipCode: '10001',
            country: 'USA'
        },
        groups: ['Work', 'Friends'],
        tags: ['colleague', 'project-lead'],
        notes: 'Great guy to work with. Very knowledgeable about React and Node.js. We worked together on the e-commerce project.',
        isFavorite: true,
        isVerified: true,
        healthScore: 85
    },
    {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@family.com',
        phone: '+1987654321',
        birthday: new Date('1985-12-03'),
        address: {
            street: '456 Oak Ave',
            city: 'Los Angeles',
            state: 'CA',
            zipCode: '90210',
            country: 'USA'
        },
        groups: ['Family'],
        tags: ['sister', 'emergency'],
        notes: 'My sister. Lives in LA with her husband and two kids. We talk every Sunday.',
        isFavorite: true,
        isEmergencyContact: true,
        healthScore: 95
    },
    {
        firstName: 'Michael',
        lastName: 'Johnson',
        email: 'michael.j@business.com',
        phone: '+1555123456',
        company: 'Johnson & Associates',
        jobTitle: 'Marketing Director',
        address: {
            street: '789 Pine St',
            city: 'Chicago',
            state: 'IL',
            zipCode: '60601',
            country: 'USA'
        },
        groups: ['Business'],
        tags: ['client', 'important'],
        notes: 'Client from the marketing campaign. Very professional and pays on time.',
        isVerified: true,
        healthScore: 78
    },
    {
        firstName: 'Sarah',
        lastName: 'Williams',
        email: 'sarah.w@email.com',
        phone: '+1444333222',
        company: 'Design Studio',
        jobTitle: 'UX Designer',
        birthday: new Date('1988-08-20'),
        address: {
            street: '321 Elm St',
            city: 'Austin',
            state: 'TX',
            zipCode: '73301',
            country: 'USA'
        },
        groups: ['Work', 'Friends'],
        tags: ['designer', 'creative'],
        notes: 'Talented designer. We collaborate on UI/UX projects. Very creative and detail-oriented.',
        isFavorite: true,
        healthScore: 88
    },
    {
        firstName: 'David',
        lastName: 'Brown',
        email: 'david.brown@spam.com',
        phone: '+1777888999',
        company: 'Spam Co.',
        jobTitle: 'Sales Rep',
        groups: ['Business'],
        tags: ['spam', 'telemarketer'],
        notes: 'Calls frequently trying to sell insurance. Very persistent.',
        spamScore: 85,
        isSpam: true,
        healthScore: 25
    },
    {
        firstName: 'Emily',
        lastName: 'Davis',
        email: 'emily.davis@doctor.com',
        phone: '+1666555444',
        company: 'City Hospital',
        jobTitle: 'Family Doctor',
        address: {
            street: '555 Health St',
            city: 'Seattle',
            state: 'WA',
            zipCode: '98101',
            country: 'USA'
        },
        groups: ['Emergency', 'VIP'],
        tags: ['doctor', 'healthcare', 'emergency'],
        notes: 'Our family doctor for 5 years. Very trustworthy and knowledgeable.',
        isFavorite: true,
        isVerified: true,
        isEmergencyContact: true,
        healthScore: 92
    },
    {
        firstName: 'Robert',
        lastName: 'Miller',
        email: 'robert.miller@neighbor.com',
        phone: '+1888777666',
        address: {
            street: '999 Neighbor Ln',
            city: 'Portland',
            state: 'OR',
            zipCode: '97201',
            country: 'USA'
        },
        groups: ['Acquaintances'],
        tags: ['neighbor', 'friendly'],
        notes: 'Lives next door. We occasionally help each other with yard work.',
        healthScore: 65
    },
    {
        firstName: 'Lisa',
        lastName: 'Wilson',
        email: 'lisa.w@school.com',
        phone: '+1999888777',
        company: 'Local Elementary',
        jobTitle: 'Teacher',
        address: {
            street: '777 School Rd',
            city: 'Denver',
            state: 'CO',
            zipCode: '80201',
            country: 'USA'
        },
        groups: ['Acquaintances'],
        tags: ['teacher', 'school'],
        notes: 'My son\'s teacher. Very patient and good with kids.',
        healthScore: 70
    },
    {
        firstName: 'James',
        lastName: 'Moore',
        email: 'james.moore@startup.com',
        phone: '+1222333444',
        company: 'Tech Startup',
        jobTitle: 'CEO',
        birthday: new Date('1982-03-10'),
        address: {
            street: '111 Innovation Dr',
            city: 'San Francisco',
            state: 'CA',
            zipCode: '94105',
            country: 'USA'
        },
        groups: ['Business', 'VIP'],
        tags: ['entrepreneur', 'networking'],
        notes: 'Met at a tech conference. His startup is doing really well. Good connection for future opportunities.',
        isFavorite: true,
        isVerified: true,
        healthScore: 82
    },
    {
        firstName: 'Maria',
        lastName: 'Garcia',
        email: 'maria.garcia@restaurant.com',
        phone: '+1555666777',
        company: 'La Casa Restaurant',
        jobTitle: 'Manager',
        address: {
            street: '222 Food St',
            city: 'Miami',
            state: 'FL',
            zipCode: '33101',
            country: 'USA'
        },
        groups: ['Business'],
        tags: ['restaurant', 'catering'],
        notes: 'Great restaurant for business lunches. Food is excellent and service is top-notch.',
        healthScore: 75
    },
    {
        firstName: 'Thomas',
        lastName: 'Anderson',
        email: 'thomas.anderson@hacker.com',
        phone: '+1333444555',
        company: 'CyberSec Ltd',
        jobTitle: 'Security Consultant',
        address: {
            street: '333 Secure Blvd',
            city: 'Washington',
            state: 'DC',
            zipCode: '20001',
            country: 'USA'
        },
        groups: ['Work'],
        tags: ['security', 'consultant', 'expert'],
        notes: 'Cybersecurity expert. Consulted with him on our company\'s security audit. Very thorough.',
        isVerified: true,
        healthScore: 80
    },
    {
        lastName: 'Taylor',
        firstName: 'Amanda',
        email: 'amanda.taylor@freelance.com',
        phone: '+1444555666',
        company: 'Freelance Writer',
        jobTitle: 'Content Creator',
        birthday: new Date('1987-11-25'),
        address: {
            street: '444 Content Ct',
            city: 'Nashville',
            state: 'TN',
            zipCode: '37201',
            country: 'USA'
        },
        groups: ['Work'],
        tags: ['writer', 'content', 'freelancer'],
        notes: 'Freelance writer for our blog. Produces high-quality content consistently.',
        healthScore: 72
    }
];

// Sample user
const sampleUser = {
    firstName: 'Demo',
    lastName: 'User',
    username: 'demouser',
    email: 'demo@example.com',
    password: 'password123'
};

async function seedDatabase() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/contact-manager', {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });

        console.log('🌱 Connected to MongoDB for seeding...');

        // Clear existing data
        await Contact.deleteMany({});
        await User.deleteMany({});

        console.log('🧹 Cleared existing data');

        // Create sample user
        const user = new User(sampleUser);
        await user.save();
        console.log('👤 Created demo user');

        // Create sample contacts
        for (const contactData of sampleContacts) {
            const contact = new Contact({
                ...contactData,
                createdBy: user._id,
                lastModifiedBy: user._id
            });
            await contact.save();
        }

        console.log(`✅ Created ${sampleContacts.length} sample contacts`);

        // Update user stats
        user.stats.contactsCreated = sampleContacts.length;
        await user.save();

        console.log('📊 Updated user statistics');
        console.log('🎉 Database seeded successfully!');
        console.log('\n📋 Demo Login Credentials:');
        console.log('Email: demo@example.com');
        console.log('Password: password123');

    } catch (error) {
        console.error('❌ Error seeding database:', error);
    } finally {
        await mongoose.connection.close();
        console.log('🔒 Database connection closed');
    }
}

// Run the seed function
if (require.main === module) {
    seedDatabase();
}

module.exports = { seedDatabase, sampleContacts, sampleUser };