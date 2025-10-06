# 🚀 Next-Gen AI-Powered Contact Management System

A professional-grade contact management web application built with Node.js, MongoDB, and modern web technologies. This system combines traditional contact management with AI-powered insights, spam detection, and advanced features like relationship mapping and emergency notifications.

## ✨ Features

### Core Features
- **CRUD Operations** - Complete Create, Read, Update, Delete functionality
- **Smart Search** - Fuzzy search with Fuse.js for typo tolerance
- **Profile Photo Upload** - Image upload with Multer and Sharp for optimization
- **Favorites System** - Mark important contacts as favorites
- **Groups & Tags** - Organize contacts with flexible categorization
- **Birthday Reminders** - Automated notifications for upcoming birthdays
- **Export/Import** - Support for CSV, JSON, and vCard formats

### Advanced Features
- **AI Insights** - Duplicate detection, usage trends, and smart suggestions
- **Spam Detection** - Community-based spam reporting and scoring
- **Relationship Mapping** - Interactive network graph with D3.js
- **Dashboard Analytics** - Charts and insights with Chart.js
- **Emergency Mode** - SMS notifications to emergency contacts
- **Data Security** - Field-level encryption for sensitive data
- **Gamification** - Badges and achievements system

### Security & Privacy
- **Authentication** - Passport.js with local strategy
- **Rate Limiting** - Express rate limiting for API protection
- **Input Validation** - Express-validator for form validation
- **Data Encryption** - Sensitive fields encrypted at rest
- **Session Management** - Secure session handling with MongoDB store

## 🛠️ Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - NoSQL database
- **Mongoose** - ODM for MongoDB

### Frontend
- **EJS** - Server-side templating
- **TailwindCSS** - Utility-first CSS framework
- **Chart.js** - Data visualization
- **D3.js** - Interactive graphs and visualizations
- **Fuse.js** - Fuzzy search functionality

### Security & Tools
- **bcryptjs** - Password hashing
- **jsonwebtoken** - JWT token management
- **helmet** - Security headers
- **multer** - File upload handling
- **nodemailer** - Email notifications
- **twilio** - SMS notifications
- **node-cron** - Scheduled tasks

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd contact-management-system
```

2. **Install dependencies**
```bash
npm install
```

3. **Environment Setup**
Create a `.env` file in the root directory:
```env
# Database
MONGODB_URI=mongodb://localhost:27017/contact-manager

# Security
SESSION_SECRET=your-super-secret-session-key
ENCRYPTION_KEY=your-32-character-encryption-key

# Email (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
FROM_EMAIL=Contact Manager <noreply@yourapp.com>

# SMS (optional)
TWILIO_ACCOUNT_SID=your-twilio-account-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=your-twilio-phone-number

# App Settings
PORT=3000
NODE_ENV=development
BASE_URL=http://localhost:3000
```

4. **Seed the database with sample data**
```bash
npm run seed
```

5. **Start the application**
```bash
# Development mode
npm run dev

# Production mode
npm start
```

6. **Access the application**
Open your browser and navigate to `http://localhost:3000`

### Default Login Credentials
- **Email:** demo@example.com
- **Password:** password123

## 📁 Project Structure

```
contact-management-system/
├── models/                 # Database models
│   ├── contact.js         # Contact schema with advanced features
│   └── user.js            # User authentication schema
├── routes/                # API routes
│   ├── contacts.js        # Contact CRUD and advanced operations
│   └── auth.js            # Authentication routes
├── views/                 # EJS templates
│   ├── layouts/           # Main layout and partials
│   ├── contacts/          # Contact-related views
│   └── auth/              # Authentication views
├── public/                # Static assets
│   ├── css/               # Stylesheets
│   ├── js/                # Client-side JavaScript
│   └── uploads/           # User uploaded files
├── services/              # Business logic services
│   ├── aiService.js       # AI insights and duplicate detection
│   ├── notificationService.js # Email and SMS notifications
│   ├── encryptionService.js   # Data encryption utilities
│   ├── shareService.js    # Secure contact sharing
│   └── backupService.js   # Export/import functionality
├── middleware/            # Express middleware
│   ├── auth.js            # Authentication middleware
│   └── errorHandler.js    # Error handling middleware
├── seeds/                 # Database seed data
│   └── sampleContacts.js  # Sample contacts for demo
├── index.js               # Main application file
└── package.json           # Dependencies and scripts
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `MONGODB_URI` | MongoDB connection string | Yes | - |
| `SESSION_SECRET` | Session encryption secret | Yes | - |
| `ENCRYPTION_KEY` | Data encryption key | Yes | - |
| `PORT` | Server port | No | 3000 |
| `NODE_ENV` | Environment mode | No | development |
| `SMTP_*` | Email configuration | No | - |
| `TWILIO_*` | SMS configuration | No | - |

### Application Settings

The application can be configured through environment variables or by modifying the configuration in `index.js`.

## 📊 Features Overview

### Contact Management
- **Create Contacts** - Add new contacts with full profile information
- **Edit Contacts** - Update contact details with change tracking
- **Delete Contacts** - Soft delete with data retention
- **Search & Filter** - Advanced search with multiple criteria
- **Bulk Operations** - Import/export multiple contacts

### Advanced Features
- **AI Duplicate Detection** - Automatic detection of duplicate contacts
- **Spam Detection** - Community-driven spam reporting system
- **Relationship Mapping** - Visual network of contact relationships
- **Emergency Contacts** - Quick access and notification system
- **Birthday Tracking** - Automated birthday reminders and notifications

### Analytics & Insights
- **Dashboard Analytics** - Visual charts and statistics
- **Usage Trends** - Track interaction patterns
- **Health Scores** - Contact engagement scoring
- **Export Reports** - Generate reports in multiple formats

## 🔒 Security

### Data Protection
- **Field Encryption** - Sensitive data encrypted at rest
- **Secure Sessions** - MongoDB-backed session storage
- **Rate Limiting** - API protection against abuse
- **Input Validation** - Comprehensive form validation
- **CSRF Protection** - Cross-site request forgery prevention

### Authentication
- **Password Hashing** - bcrypt with salt rounds
- **Session Management** - Secure session handling
- **Account Security** - Password policies and validation

## 🚀 Deployment

### Production Deployment

1. **Environment Setup**
```bash
export NODE_ENV=production
export MONGODB_URI=mongodb://your-production-db
export SESSION_SECRET=your-production-secret
# ... other environment variables
```

2. **Build and Start**
```bash
npm install --production
npm start
```

### Docker Deployment

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📝 API Documentation

### Contact Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/contacts` | List all contacts |
| GET | `/contacts/new` | Show create form |
| POST | `/contacts` | Create new contact |
| GET | `/contacts/:id` | Show contact details |
| PUT | `/contacts/:id` | Update contact |
| DELETE | `/contacts/:id` | Delete contact |

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/auth/login` | Show login form |
| POST | `/auth/login` | Authenticate user |
| GET | `/auth/register` | Show registration form |
| POST | `/auth/register` | Register new user |
| POST | `/auth/logout` | Logout user |

## 🐛 Troubleshooting

### Common Issues

**MongoDB Connection Issues**
- Ensure MongoDB is running
- Check connection string in `.env`
- Verify network connectivity

**File Upload Issues**
- Check upload directory permissions
- Verify file size limits
- Ensure proper Multer configuration

**Email/SMS Not Working**
- Verify SMTP/Twilio credentials
- Check API rate limits
- Ensure proper environment variables

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with ❤️ using Node.js and MongoDB
- UI components inspired by modern design systems
- Security practices following OWASP guidelines
- Performance optimizations based on best practices

## 📞 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the troubleshooting section above

---

**Happy Contact Managing! 🎉**