#!/bin/bash

# Contact Management System Startup Script

echo "🚀 Starting Contact Management System..."
echo "========================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

# Check if MongoDB is running
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running. Please start MongoDB first:"
    echo "   - On macOS: brew services start mongodb-community"
    echo "   - On Ubuntu: sudo systemctl start mongod"
    echo "   - On Windows: net start MongoDB"
    echo ""
    echo "Or start manually: mongod"
    echo ""
    read -p "Press Enter to continue anyway (MongoDB connection will fail)..."
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install dependencies"
        exit 1
    fi
    echo "✅ Dependencies installed successfully"
else
    echo "✅ Dependencies already installed"
fi

# Create uploads directory if it doesn't exist
if [ ! -d "public/uploads" ]; then
    echo "📁 Creating uploads directory..."
    mkdir -p public/uploads
    echo "✅ Uploads directory created"
fi

# Check if database is seeded
echo "🌱 Checking database..."
node -e "
const mongoose = require('mongoose');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/contact_manager')
  .then(async () => {
    const Contact = require('./models/contact');
    const count = await Contact.countDocuments();
    if (count === 0) {
      console.log('📊 Database is empty. Seeding with sample data...');
      process.exit(1); // Signal to seed
    } else {
      console.log('✅ Database has ' + count + ' contacts');
      process.exit(0);
    }
  })
  .catch(err => {
    console.log('❌ Database connection failed:', err.message);
    process.exit(2);
  });
"

DB_STATUS=$?

if [ $DB_STATUS -eq 1 ]; then
    echo "🌱 Seeding database with sample data..."
    npm run seed
    if [ $? -ne 0 ]; then
        echo "❌ Failed to seed database"
        exit 1
    fi
    echo "✅ Database seeded successfully"
elif [ $DB_STATUS -eq 2 ]; then
    echo "❌ Cannot connect to MongoDB. Please check your MongoDB installation and connection."
    exit 1
fi

# Start the application
echo ""
echo "🚀 Starting the application..."
echo "📱 Open your browser and go to: http://localhost:3000"
echo "📊 Dashboard: http://localhost:3000/dashboard"
echo "👥 Contacts: http://localhost:3000/contacts"
echo "📈 Analytics: http://localhost:3000/analytics"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

npm start