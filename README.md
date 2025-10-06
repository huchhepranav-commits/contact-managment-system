# 🚀 Next-Gen Contact Management System

A professional, AI-powered contact management web application built with modern technologies and best practices.

## ✨ Features

### 🎯 Core Features
- **CRUD Operations** - Add, edit, delete, and view contacts with comprehensive information
- **Smart Search** - Fuzzy search with Fuse.js for typos and partial matches
- **Profile Photos** - Upload and manage contact profile pictures
- **Favorites System** - Mark important contacts as favorites
- **Groups & Tags** - Organize contacts with customizable groups and tags
- **Birthday Reminders** - Track and get notified of upcoming birthdays
- **Export/Import** - Support for CSV export and import
- **Dashboard Analytics** - Visual insights with charts and statistics
- **Network Visualization** - Interactive D3.js relationship mapping

### 🔹 Truecaller-Inspired Features
- **Spam Detection** - Community-based spam reporting and scoring
- **Trust Scores** - Contact reliability scoring system
- **Verified Badges** - Mark verified contacts
- **Blacklist Management** - Block unwanted contacts
- **Contact Insights** - Track engagement and interaction patterns

### 🌟 Next-Gen Innovations
- **AI-Ready Architecture** - Hooks for machine learning integration
- **Relationship Mapping** - Interactive network graph visualization
- **Contact Enrichment** - Auto-suggest missing information
- **Smart Reminders** - Contextual reminder system
- **Advanced Analytics** - Group distribution, city mapping, engagement metrics
- **Emergency Mode** - Quick access to emergency contacts
- **Multi-format Support** - CSV, JSON, vCard export capabilities
- **Responsive Design** - Mobile-first, professional UI

## 🛠️ Technology Stack

- **Backend**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **Frontend**: EJS templating with TailwindCSS
- **JavaScript Libraries**: 
  - Fuse.js (fuzzy search)
  - Chart.js (analytics)
  - D3.js (network visualization)
- **File Upload**: Multer for profile photos
- **Security**: Helmet, data encryption, input validation
- **Scheduling**: Node-cron for automated tasks

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd contact-manager
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/contact-manager
   SESSION_SECRET=your-super-secret-session-key-here
   ENCRYPTION_KEY=your-32-character-encryption-key-here
   NODE_ENV=development
   ```

4. **Start MongoDB**
   ```bash
   # If using local MongoDB
   mongod
   
   # Or use MongoDB Atlas cloud service
   ```

5. **Seed the database with sample data**
   ```bash
   npm run seed
   ```

6. **Start the application**
   ```bash
   # Development mode with auto-reload
   npm run dev
   
   # Production mode
   npm start
   ```

7. **Access the application**
   - Main App: http://localhost:3000
   - Dashboard: http://localhost:3000/dashboard
   - Network View: http://localhost:3000/network

## 📁 Project Structure

```
contact-manager/
├── models/
│   └── contact.js              # Mongoose contact schema
├── routes/
│   └── contacts.js             # Contact routes and API endpoints
├── views/
│   ├── layouts/
│   │   └── main.ejs           # Main layout template
│   ├── contacts/
│   │   ├── index.ejs          # Contact list view
│   │   ├── form.ejs           # Add/edit contact form
│   │   └── detail.ejs         # Contact detail view
│   ├── dashboard.ejs          # Analytics dashboard
│   ├── network.ejs            # Network visualization
│   └── error.ejs              # Error page
├── public/
│   ├── js/
│   │   └── main.js            # Client-side JavaScript
│   ├── css/
│   │   └── input.css          # TailwindCSS styles
│   ├── uploads/               # Profile photo storage
│   └── exports/               # CSV export storage
├── seeds/
│   └── sampleContacts.js      # Database seeder
├── index.js                   # Main server file
├── package.json               # Dependencies and scripts
└── README.md                  # This file
```

## 🎨 Features Overview

### Contact Management
- **Comprehensive Contact Info**: Name, multiple phones/emails, addresses, company details
- **Profile Photos**: Upload and display contact photos
- **Smart Organization**: Groups (Family, Friends, Work, etc.) and custom tags
- **Advanced Search**: Real-time fuzzy search across all contact fields

### Analytics Dashboard
- **Contact Statistics**: Total, favorites, emergency, blocked contacts
- **Visual Charts**: Group distribution pie chart, city distribution bar chart
- **Recent Activity**: Latest added contacts and upcoming birthdays
- **Engagement Metrics**: Contact frequency and interaction tracking

### Network Visualization
- **Interactive Graph**: D3.js powered relationship mapping
- **Connection Analysis**: Shared groups, companies, and tags create connections
- **Filter Options**: Group filtering and layout customization
- **Network Statistics**: Density, top connectors, distribution analysis

### Data Management
- **CSV Import/Export**: Bulk operations for contact data
- **Data Validation**: Server-side validation with error handling
- **Encryption**: Sensitive data (phones/emails) encrypted at rest
- **Backup Ready**: Easy database export and migration

## 🔧 Configuration

### Environment Variables
```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/contact-manager

# Security
SESSION_SECRET=your-super-secret-session-key-here
ENCRYPTION_KEY=your-32-character-encryption-key-here

# Email Notifications (Optional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# AI/ML Integration (Optional)
OPENAI_API_KEY=your-openai-key-here
```

### Database Indexes
The application automatically creates indexes for:
- Name fields (firstName, lastName)
- Contact information (phone numbers, emails)
- Organization fields (groups, tags)
- Search optimization (favorites, spam scores)

## 🚀 Deployment

### Production Deployment

1. **Set environment variables**
   ```bash
   export NODE_ENV=production
   export MONGODB_URI=your-production-mongodb-url
   export SESSION_SECRET=your-production-secret
   ```

2. **Build CSS (if using custom Tailwind)**
   ```bash
   npm run build-css
   ```

3. **Start the application**
   ```bash
   npm start
   ```

### Docker Deployment (Optional)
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
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 API Endpoints

### Contact Operations
- `GET /contacts` - List contacts with pagination and filtering
- `POST /contacts` - Create new contact
- `GET /contacts/:id` - Get contact details
- `PUT /contacts/:id` - Update contact
- `DELETE /contacts/:id` - Delete contact

### Special Features
- `POST /contacts/:id/favorite` - Toggle favorite status
- `POST /contacts/:id/spam` - Report spam
- `GET /contacts/export/csv` - Export contacts to CSV
- `POST /contacts/import/csv` - Import contacts from CSV

### Analytics
- `GET /dashboard` - Analytics dashboard
- `GET /network` - Network visualization
- `GET /api/contacts/search` - Search API for autocomplete

## 🔮 Future Enhancements

- **AI Integration**: OpenAI GPT for contact insights and suggestions
- **Real-time Sync**: WebSocket support for live updates
- **Mobile App**: React Native companion app
- **Advanced Analytics**: Machine learning for relationship predictions
- **Social Integration**: LinkedIn, Facebook contact sync
- **Voice Notes**: Audio memo attachments
- **Geolocation**: Contact location mapping
- **Multi-language**: Internationalization support

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **TailwindCSS** for the beautiful UI framework
- **Chart.js** for analytics visualization
- **D3.js** for network graph capabilities
- **Fuse.js** for powerful fuzzy search
- **MongoDB** for flexible data storage
- **Express.js** for the robust web framework

---

**Built with ❤️ for modern contact management**

For support or questions, please open an issue in the repository.