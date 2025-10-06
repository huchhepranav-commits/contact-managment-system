const mongoose = require('mongoose');
const Contact = require('../models/contact');
require('dotenv').config();

// Sample contacts data
const sampleContacts = [
    {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+1-555-0123',
        company: 'Tech Solutions Inc.',
        jobTitle: 'Software Engineer',
        department: 'Engineering',
        bio: 'Experienced software engineer with expertise in full-stack development and cloud technologies.',
        address: {
            street: '123 Main Street',
            city: 'San Francisco',
            state: 'CA',
            country: 'USA',
            zipCode: '94105'
        },
        socialLinks: {
            linkedin: 'https://linkedin.com/in/johndoe',
            twitter: 'https://twitter.com/johndoe',
            website: 'https://johndoe.dev'
        },
        groups: ['Work', 'VIP'],
        tags: ['developer', 'tech', 'senior'],
        isFavorite: true,
        isVerified: true,
        birthday: new Date('1990-05-15'),
        anniversary: new Date('2018-06-20'),
        isEmergencyContact: false,
        healthScore: 85,
        interactionCount: 12,
        lastInteraction: new Date('2024-01-15'),
        notes: [
            {
                content: 'Met at tech conference 2023. Very knowledgeable about React and Node.js.',
                isImportant: true
            }
        ]
    },
    {
        firstName: 'Sarah',
        lastName: 'Johnson',
        email: 'sarah.johnson@email.com',
        phone: '+1-555-0456',
        company: 'Marketing Pro LLC',
        jobTitle: 'Marketing Director',
        department: 'Marketing',
        bio: 'Creative marketing professional with 8+ years of experience in digital marketing and brand strategy.',
        address: {
            street: '456 Oak Avenue',
            city: 'New York',
            state: 'NY',
            country: 'USA',
            zipCode: '10001'
        },
        socialLinks: {
            linkedin: 'https://linkedin.com/in/sarahjohnson',
            instagram: 'https://instagram.com/sarahj_marketing',
            website: 'https://sarahjohnson.marketing'
        },
        groups: ['Work', 'Friends'],
        tags: ['marketing', 'creative', 'strategy'],
        isFavorite: true,
        isVerified: true,
        birthday: new Date('1988-12-03'),
        isEmergencyContact: true,
        emergencyPriority: 2,
        healthScore: 92,
        interactionCount: 8,
        lastInteraction: new Date('2024-01-10'),
        notes: [
            {
                content: 'Great collaborator on the Q4 campaign. Always delivers on time.',
                isImportant: false
            }
        ]
    },
    {
        firstName: 'Michael',
        lastName: 'Chen',
        email: 'michael.chen@techcorp.com',
        phone: '+1-555-0789',
        company: 'TechCorp Industries',
        jobTitle: 'Product Manager',
        department: 'Product',
        bio: 'Strategic product manager with a passion for user experience and data-driven decision making.',
        address: {
            street: '789 Pine Street',
            city: 'Seattle',
            state: 'WA',
            country: 'USA',
            zipCode: '98101'
        },
        socialLinks: {
            linkedin: 'https://linkedin.com/in/michaelchen',
            twitter: 'https://twitter.com/mchen_pm'
        },
        groups: ['Work'],
        tags: ['product', 'strategy', 'ux'],
        isFavorite: false,
        isVerified: true,
        birthday: new Date('1985-08-22'),
        healthScore: 78,
        interactionCount: 5,
        lastInteraction: new Date('2024-01-08')
    },
    {
        firstName: 'Emily',
        lastName: 'Davis',
        email: 'emily.davis@family.com',
        phone: '+1-555-0321',
        company: 'Freelance Designer',
        jobTitle: 'UI/UX Designer',
        department: 'Design',
        bio: 'Creative UI/UX designer specializing in mobile app design and user research.',
        address: {
            street: '321 Elm Street',
            city: 'Austin',
            state: 'TX',
            country: 'USA',
            zipCode: '73301'
        },
        socialLinks: {
            linkedin: 'https://linkedin.com/in/emilydavis',
            instagram: 'https://instagram.com/emily_designs',
            website: 'https://emilydavis.design'
        },
        groups: ['Family', 'Friends'],
        tags: ['design', 'creative', 'freelance'],
        isFavorite: true,
        isVerified: false,
        birthday: new Date('1992-03-10'),
        isEmergencyContact: true,
        emergencyPriority: 1,
        healthScore: 88,
        interactionCount: 15,
        lastInteraction: new Date('2024-01-12'),
        notes: [
            {
                content: 'Sister - always there when I need help with design decisions.',
                isImportant: true
            }
        ]
    },
    {
        firstName: 'Robert',
        lastName: 'Wilson',
        email: 'robert.wilson@consulting.com',
        phone: '+1-555-0654',
        company: 'Wilson Consulting',
        jobTitle: 'Business Consultant',
        department: 'Consulting',
        bio: 'Senior business consultant specializing in digital transformation and process optimization.',
        address: {
            street: '654 Maple Drive',
            city: 'Chicago',
            state: 'IL',
            country: 'USA',
            zipCode: '60601'
        },
        socialLinks: {
            linkedin: 'https://linkedin.com/in/robertwilson',
            website: 'https://wilsonconsulting.com'
        },
        groups: ['Work', 'VIP'],
        tags: ['consulting', 'business', 'strategy'],
        isFavorite: false,
        isVerified: true,
        birthday: new Date('1975-11-18'),
        healthScore: 75,
        interactionCount: 3,
        lastInteraction: new Date('2024-01-05')
    },
    {
        firstName: 'Lisa',
        lastName: 'Anderson',
        email: 'lisa.anderson@healthcare.org',
        phone: '+1-555-0987',
        company: 'City General Hospital',
        jobTitle: 'Nurse Practitioner',
        department: 'Emergency Medicine',
        bio: 'Dedicated healthcare professional with expertise in emergency medicine and patient care.',
        address: {
            street: '987 Cedar Lane',
            city: 'Boston',
            state: 'MA',
            country: 'USA',
            zipCode: '02101'
        },
        socialLinks: {
            linkedin: 'https://linkedin.com/in/lisaanderson'
        },
        groups: ['Family', 'Emergency'],
        tags: ['healthcare', 'nurse', 'emergency'],
        isFavorite: true,
        isVerified: true,
        birthday: new Date('1987-07-25'),
        isEmergencyContact: true,
        emergencyPriority: 1,
        healthScore: 95,
        interactionCount: 20,
        lastInteraction: new Date('2024-01-14'),
        notes: [
            {
                content: 'Best friend from college. Always reliable in emergencies.',
                isImportant: true
            }
        ]
    },
    {
        firstName: 'David',
        lastName: 'Brown',
        email: 'david.brown@finance.com',
        phone: '+1-555-0147',
        company: 'First National Bank',
        jobTitle: 'Financial Advisor',
        department: 'Wealth Management',
        bio: 'Certified financial advisor helping clients achieve their financial goals through strategic planning.',
        address: {
            street: '147 Walnut Street',
            city: 'Miami',
            state: 'FL',
            country: 'USA',
            zipCode: '33101'
        },
        socialLinks: {
            linkedin: 'https://linkedin.com/in/davidbrown',
            website: 'https://davidbrown.finance'
        },
        groups: ['Work'],
        tags: ['finance', 'advisor', 'wealth'],
        isFavorite: false,
        isVerified: true,
        birthday: new Date('1980-09-12'),
        healthScore: 70,
        interactionCount: 2,
        lastInteraction: new Date('2024-01-03')
    },
    {
        firstName: 'Jennifer',
        lastName: 'Taylor',
        email: 'jennifer.taylor@education.edu',
        phone: '+1-555-0258',
        company: 'State University',
        jobTitle: 'Professor',
        department: 'Computer Science',
        bio: 'Computer science professor and researcher specializing in artificial intelligence and machine learning.',
        address: {
            street: '258 University Avenue',
            city: 'Berkeley',
            state: 'CA',
            country: 'USA',
            zipCode: '94720'
        },
        socialLinks: {
            linkedin: 'https://linkedin.com/in/jennifertaylor',
            twitter: 'https://twitter.com/jtaylor_ai',
            website: 'https://jennifertaylor.ai'
        },
        groups: ['Work', 'Acquaintances'],
        tags: ['education', 'ai', 'research'],
        isFavorite: false,
        isVerified: true,
        birthday: new Date('1978-04-30'),
        healthScore: 65,
        interactionCount: 1,
        lastInteraction: new Date('2023-12-20')
    },
    {
        firstName: 'James',
        lastName: 'Miller',
        email: 'james.miller@spam.com',
        phone: '+1-555-0369',
        company: 'Unknown',
        jobTitle: 'Unknown',
        bio: 'Suspicious contact with multiple spam reports.',
        groups: ['Blocked'],
        tags: ['spam', 'blocked'],
        isFavorite: false,
        isVerified: false,
        isSpam: true,
        spamScore: 85,
        spamReports: [
            {
                reportedBy: 'system',
                reason: 'Telemarketing',
                reportedAt: new Date('2024-01-01')
            },
            {
                reportedBy: 'user1',
                reason: 'Fraud',
                reportedAt: new Date('2024-01-05')
            }
        ],
        healthScore: 10,
        interactionCount: 0
    },
    {
        firstName: 'Maria',
        lastName: 'Garcia',
        email: 'maria.garcia@restaurant.com',
        phone: '+1-555-0741',
        company: 'Garcia Family Restaurant',
        jobTitle: 'Owner/Chef',
        department: 'Culinary',
        bio: 'Restaurant owner and head chef specializing in authentic Mexican cuisine.',
        address: {
            street: '741 Spice Street',
            city: 'Los Angeles',
            state: 'CA',
            country: 'USA',
            zipCode: '90028'
        },
        socialLinks: {
            instagram: 'https://instagram.com/maria_garcia_kitchen',
            website: 'https://garciarestaurant.com'
        },
        groups: ['Friends', 'VIP'],
        tags: ['restaurant', 'chef', 'food'],
        isFavorite: true,
        isVerified: false,
        birthday: new Date('1983-12-08'),
        healthScore: 82,
        interactionCount: 6,
        lastInteraction: new Date('2024-01-11'),
        notes: [
            {
                content: 'Amazing chef! Her restaurant is my go-to for special occasions.',
                isImportant: false
            }
        ]
    }
];

// Connect to MongoDB and seed data
async function seedDatabase() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/contact_manager', {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        
        console.log('✅ Connected to MongoDB');
        
        // Clear existing contacts
        await Contact.deleteMany({});
        console.log('🗑️  Cleared existing contacts');
        
        // Insert sample contacts
        const contacts = await Contact.insertMany(sampleContacts);
        console.log(`✅ Inserted ${contacts.length} sample contacts`);
        
        // Update health scores for all contacts
        for (const contact of contacts) {
            await contact.updateHealthScore();
        }
        console.log('✅ Updated health scores for all contacts');
        
        console.log('\n🎉 Database seeded successfully!');
        console.log('\nSample contacts created:');
        contacts.forEach((contact, index) => {
            console.log(`${index + 1}. ${contact.fullName} (${contact.email}) - ${contact.groups.join(', ')}`);
        });
        
        console.log('\n📊 Statistics:');
        console.log(`- Total contacts: ${contacts.length}`);
        console.log(`- Favorites: ${contacts.filter(c => c.isFavorite).length}`);
        console.log(`- Verified: ${contacts.filter(c => c.isVerified).length}`);
        console.log(`- Emergency contacts: ${contacts.filter(c => c.isEmergencyContact).length}`);
        console.log(`- Spam contacts: ${contacts.filter(c => c.isSpam).length}`);
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding database:', error);
        process.exit(1);
    }
}

// Run the seed function
if (require.main === module) {
    seedDatabase();
}

module.exports = { sampleContacts, seedDatabase };