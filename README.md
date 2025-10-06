# 🚀 Next-Gen Contact Management System

A professional, feature-rich contact management system built with Node.js, MongoDB, and modern web technologies.

## ✨ Features

### Core Features
- **CRUD Operations** - Add, edit, delete, and view contacts
- **Smart Search** - Fuzzy search with Fuse.js for typos and partial matches
- **Profile Photos** - Upload and manage contact profile pictures
- **Favorites System** - Mark important contacts as favorites
- **Groups & Tags** - Organize contacts with custom groups and tags
- **Birthday Reminders** - Track and get notified about upcoming birthdays
- **Export/Import** - Support for CSV, JSON, and vCard formats
- **Analytics Dashboard** - Charts and statistics about your contacts

### Advanced Features
- **Spam Detection** - Community-based spam reporting and scoring
- **Health Scoring** - AI-powered contact engagement scoring
- **Emergency Contacts** - Mark and prioritize emergency contacts
- **Social Links** - LinkedIn, Twitter, Facebook, Instagram, and website links
- **Notes & Reminders** - Add searchable notes and set reminders
- **Address Management** - Complete address information with geolocation
- **Organization Details** - Company, job title, and department tracking
- **Data Security** - Encrypted sensitive fields (phone/email)
- **Responsive Design** - Modern, mobile-friendly interface

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose ODM
- **Frontend**: EJS templating, TailwindCSS
- **JavaScript Libraries**: Fuse.js (search), Chart.js (analytics), D3.js (visualizations)
- **File Upload**: Multer for profile photo handling
- **Security**: Helmet, rate limiting, data encryption

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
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

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```env
   NODE_ENV=development
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/contact_manager
   SESSION_SECRET=your-super-secret-session-key-here
   UPLOAD_PATH=./public/uploads
   MAX_FILE_SIZE=5242880
   ENCRYPTION_KEY=your-encryption-key-here
   ```

4. **Start MongoDB**
   ```bash
   # On macOS with Homebrew
   brew services start mongodb-community
   
   # On Ubuntu/Debian
   sudo systemctl start mongod
   
   # On Windows
   net start MongoDB
   ```

5. **Seed the database with sample data**
   ```bash
   npm run seed
   ```

6. **Start the application**
   ```bash
   npm start
   ```

7. **Open your browser**
   Navigate to `http://localhost:3000`

## 📱 Usage

### Dashboard
- View contact statistics and recent activity
- Quick access to favorite contacts
- Upcoming birthday reminders
- Quick action buttons

### Contact Management
- **Add Contact**: Click "Add Contact" to create new contacts
- **Search**: Use the search bar to find contacts quickly
- **Filter**: Filter by groups, favorites, or search terms
- **Edit**: Click the edit icon to modify contact information
- **Delete**: Click the delete icon to remove contacts
- **View Details**: Click on a contact to see full details

### Analytics
- View contact distribution by groups
- Monthly growth charts
- Export data in multiple formats
- Detailed statistics tables

### Profile Photos
- Upload photos when adding or editing contacts
- Supported formats: PNG, JPG, GIF, WebP
- Maximum file size: 5MB
- Photos are stored in `public/uploads/`

## 🔧 Configuration

### Environment Variables
- `NODE_ENV`: Environment mode (development/production)
- `PORT`: Server port (default: 3000)
- `MONGODB_URI`: MongoDB connection string
- `SESSION_SECRET`: Secret key for sessions
- `UPLOAD_PATH`: Directory for uploaded files
- `MAX_FILE_SIZE`: Maximum file upload size in bytes
- `ENCRYPTION_KEY`: Key for encrypting sensitive data

### Database Configuration
The application uses MongoDB with the following collections:
- `contacts`: Main contact information
- `sessions`: User session data (if using MongoDB session store)

## 📊 API Endpoints

### Contacts
- `GET /` - Dashboard
- `GET /contacts` - List all contacts
- `GET /contacts/add` - Add contact form
- `POST /contacts` - Create new contact
- `GET /contacts/:id` - View contact details
- `GET /contacts/:id/edit` - Edit contact form
- `PUT /contacts/:id` - Update contact
- `DELETE /contacts/:id` - Delete contact
- `PATCH /contacts/:id/favorite` - Toggle favorite status

### Search & Analytics
- `GET /search` - Search contacts (AJAX)
- `GET /analytics` - Analytics dashboard
- `GET /export/:format` - Export contacts (CSV/JSON/vCard)
- `POST /import` - Import contacts

### Spam Management
- `POST /contacts/:id/spam` - Report contact as spam

## 🎨 Customization

### Styling
- Modify `public/css/style.css` for custom styles
- TailwindCSS classes are used throughout the application
- Responsive design works on all screen sizes

### Adding New Fields
1. Update the Contact model in `models/contact.js`
2. Add form fields in the add/edit views
3. Update the display logic in detail views
4. Modify the search functionality if needed

### Adding New Features
1. Create new routes in `routes/contacts.js`
2. Add corresponding views in `views/`
3. Update the navigation in `views/layouts/main.ejs`
4. Add JavaScript functionality in `public/js/`

## 🔒 Security Features

- **Data Encryption**: Sensitive fields (phone, email) are encrypted
- **Rate Limiting**: API endpoints are rate-limited
- **Input Validation**: All inputs are validated and sanitized
- **File Upload Security**: Only image files are allowed
- **Session Security**: Secure session configuration
- **CSP Headers**: Content Security Policy headers

## 🚀 Deployment

### Production Setup
1. Set `NODE_ENV=production`
2. Use a production MongoDB instance
3. Set secure session secrets
4. Configure proper file upload paths
5. Set up reverse proxy (nginx)
6. Use PM2 for process management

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
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the code comments

## 🔄 Updates

### Version 1.0.0
- Initial release
- Core contact management features
- Profile photo upload
- Search and filtering
- Analytics dashboard
- Export/import functionality
- Spam detection system
- Responsive design

---

**Built with ❤️ using Node.js, MongoDB, and modern web technologies.**