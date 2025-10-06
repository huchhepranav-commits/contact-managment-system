const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const cron = require('node-cron');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Import routes
const contactRoutes = require('./routes/contacts');
const aiRoutes = require('./routes/ai');

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.jsdelivr.net"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://d3js.org"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"]
    }
  }
}));

app.use(cors());
app.use(compression());

// Logging
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/contact-manager', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('✅ Connected to MongoDB');
})
.catch((err) => {
  console.error('❌ MongoDB connection error:', err);
  process.exit(1);
});

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-here',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI || 'mongodb://localhost:27017/contact-manager'
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Use express-ejs-layouts
const expressLayouts = require('express-ejs-layouts');
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// Global variables for views
app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  res.locals.moment = require('moment');
  next();
});

// Routes
app.use('/contacts', contactRoutes);
app.use('/api', aiRoutes);

// Home route - redirect to contacts
app.get('/', (req, res) => {
  res.redirect('/contacts');
});

// Dashboard route
app.get('/dashboard', async (req, res) => {
  try {
    const Contact = require('./models/contact');
    
    // Get analytics data
    const totalContacts = await Contact.countDocuments();
    const favoriteContacts = await Contact.countDocuments({ isFavorite: true });
    const emergencyContacts = await Contact.countDocuments({ isEmergencyContact: true });
    const blockedContacts = await Contact.countDocuments({ isBlocked: true });
    
    // Group distribution
    const groupStats = await Contact.aggregate([
      { $unwind: '$groups' },
      { $group: { _id: '$groups', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    // Recent contacts
    const recentContacts = await Contact.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('firstName lastName profilePhoto createdAt');
    
    // Upcoming birthdays
    const upcomingBirthdays = await Contact.findUpcomingBirthdays(30);
    
    // City distribution
    const cityStats = await Contact.aggregate([
      { $unwind: '$addresses' },
      { $match: { 'addresses.city': { $exists: true, $ne: '' } } },
      { $group: { _id: '$addresses.city', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);
    
    res.render('dashboard', {
      title: 'Dashboard',
      totalContacts,
      favoriteContacts,
      emergencyContacts,
      blockedContacts,
      groupStats,
      recentContacts,
      upcomingBirthdays,
      cityStats
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).render('error', { 
      title: 'Error',
      message: 'Failed to load dashboard',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// Network visualization route
app.get('/network', async (req, res) => {
  try {
    const Contact = require('./models/contact');
    
    // Get contacts with relationships for network graph
    const contacts = await Contact.find()
      .select('firstName lastName groups tags company addresses')
      .lean();
    
    res.render('network', {
      title: 'Contact Network',
      contacts: JSON.stringify(contacts)
    });
  } catch (error) {
    console.error('Network error:', error);
    res.status(500).render('error', { 
      title: 'Error',
      message: 'Failed to load network visualization',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

// API routes for AJAX requests
app.get('/api/contacts/search', async (req, res) => {
  try {
    const Contact = require('./models/contact');
    const { q } = req.query;
    
    if (!q) {
      return res.json([]);
    }
    
    const contacts = await Contact.find({
      $or: [
        { firstName: { $regex: q, $options: 'i' } },
        { lastName: { $regex: q, $options: 'i' } },
        { 'phoneNumbers.number': { $regex: q, $options: 'i' } },
        { 'emails.address': { $regex: q, $options: 'i' } },
        { company: { $regex: q, $options: 'i' } }
      ]
    })
    .select('firstName lastName phoneNumbers emails profilePhoto')
    .limit(10);
    
    res.json(contacts);
  } catch (error) {
    console.error('Search API error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Birthday notification cron job (runs daily at 9 AM)
cron.schedule('0 9 * * *', async () => {
  try {
    const Contact = require('./models/contact');
    const todaysBirthdays = await Contact.findUpcomingBirthdays(1);
    
    if (todaysBirthdays.length > 0) {
      console.log(`🎂 ${todaysBirthdays.length} birthday(s) today:`, 
        todaysBirthdays.map(c => c.fullName).join(', '));
      
      // Here you could send email notifications or push notifications
      // Implementation depends on your notification service
    }
  } catch (error) {
    console.error('Birthday cron job error:', error);
  }
});

// Reminder check cron job (runs every hour)
cron.schedule('0 * * * *', async () => {
  try {
    const Contact = require('./models/contact');
    const now = new Date();
    const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
    
    const contactsWithReminders = await Contact.find({
      'reminders.date': {
        $gte: now,
        $lte: oneHourFromNow
      },
      'reminders.isActive': true
    });
    
    if (contactsWithReminders.length > 0) {
      console.log(`⏰ ${contactsWithReminders.length} reminder(s) due within the hour`);
      // Process reminders here
    }
  } catch (error) {
    console.error('Reminder cron job error:', error);
  }
});

// Error handling middleware
app.use((req, res, next) => {
  res.status(404).render('error', {
    title: 'Page Not Found',
    message: 'The page you are looking for does not exist.',
    error: {}
  });
});

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).render('error', {
    title: 'Error',
    message: err.message || 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  mongoose.connection.close(() => {
    console.log('MongoDB connection closed.');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  mongoose.connection.close(() => {
    console.log('MongoDB connection closed.');
    process.exit(0);
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Contact Manager Server running on http://localhost:${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}/dashboard`);
  console.log(`🕸️  Network: http://localhost:${PORT}/network`);
  console.log(`👥 Contacts: http://localhost:${PORT}/contacts`);
});