require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const mongoose = require('mongoose');
const expressLayouts = require('express-ejs-layouts');
const cron = require('node-cron');

const app = express();

// MongoDB Connection
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/contact_manager';
mongoose
  .connect(mongoUri)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Middleware
app.use(helmet());
app.use(compression());
app.use(morgan('dev'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Static
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// View Engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// Routes
const contactsRouter = require('./routes/contacts');
app.use('/', contactsRouter);

// Root redirect
app.get('*', (req, res) => res.redirect('/contacts'));

// Cron jobs (birthday reminders)
const Contact = require('./models/contact');
cron.schedule('0 9 * * *', async () => {
  try {
    const today = new Date();
    const month = today.getMonth();
    const date = today.getDate();

    const contacts = await Contact.find({ birthday: { $exists: true } });
    const todaysBirthdays = contacts.filter((c) => {
      if (!c.birthday) return false;
      const b = new Date(c.birthday);
      return b.getMonth() === month && b.getDate() === date;
    });

    if (todaysBirthdays.length) {
      console.log(`🎂 Birthdays today: ${todaysBirthdays.map((c) => c.firstName).join(', ')}`);
    }
  } catch (err) {
    console.error('Cron job error', err);
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
