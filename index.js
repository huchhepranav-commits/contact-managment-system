import path from 'path';
import express from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import helmet from 'helmet';
import methodOverride from 'method-override';
import cookieParser from 'cookie-parser';
import ejsMate from 'ejs-mate';
import nodeCron from 'node-cron';
import xss from 'xss-clean';

import contactsRouter from './routes/contacts.js';

dotenv.config();

const app = express();
const __dirname = path.dirname(new URL(import.meta.url).pathname);

// DB connect
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ai_contact_manager';
mongoose.connect(mongoUri).then(() => {
  console.log('MongoDB connected');
}).catch((err) => {
  console.error('MongoDB connection error', err);
  process.exit(1);
});

// View engine
app.engine('ejs', ejsMate);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(helmet());
app.use(xss());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(methodOverride('_method'));
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Sessions (optional for future auth)
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 },
    store: MongoStore.create({ mongoUrl: mongoUri }),
  })
);

// Routes
app.get('/', (req, res) => res.redirect('/contacts'));
app.use('/contacts', contactsRouter);

// Simple dashboard route placeholder
app.get('/dashboard', (req, res) => {
  res.render('dashboard', {
    title: 'Dashboard',
  });
});

// Cron: daily birthday reminder at 8AM server time
nodeCron.schedule('0 8 * * *', async () => {
  const { default: Contact } = await import('./models/contact.js');
  const today = new Date();
  const month = today.getMonth();
  const date = today.getDate();
  const contacts = await Contact.find({ birthday: { $exists: true } });
  const todaysBirthdays = contacts.filter((c) => {
    if (!c.birthday) return false;
    const d = new Date(c.birthday);
    return d.getMonth() === month && d.getDate() === date;
  });
  if (todaysBirthdays.length) {
    console.log(`🎂 Birthday reminders for: ${todaysBirthdays.map((c) => c.fullName).join(', ')}`);
  }
});

// 404
app.use((req, res) => {
  res.status(404).render('404', { title: 'Not Found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('500', { title: 'Server Error', error: err });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Server running at http://localhost:${port}`));
