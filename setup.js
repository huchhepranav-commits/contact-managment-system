#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

console.log('🚀 Setting up Contact Manager...\n');

// Generate encryption key
const encryptionKey = crypto.randomBytes(32).toString('hex');
const sessionSecret = crypto.randomBytes(64).toString('hex');

// Create .env file if it doesn't exist
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  const envContent = `PORT=3000
MONGODB_URI=mongodb://localhost:27017/contact-manager
SESSION_SECRET=${sessionSecret}
ENCRYPTION_KEY=${encryptionKey}
NODE_ENV=development

# Email Configuration (optional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# AI/ML API Keys (optional)
OPENAI_API_KEY=your-openai-key-here
TENSORFLOW_MODEL_URL=your-model-url-here
`;

  fs.writeFileSync(envPath, envContent);
  console.log('✅ Created .env file with secure keys');
} else {
  console.log('⚠️  .env file already exists, skipping...');
}

// Ensure required directories exist
const directories = [
  'public/uploads',
  'public/exports',
  'public/css'
];

directories.forEach(dir => {
  const dirPath = path.join(__dirname, dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✅ Created directory: ${dir}`);
  }
});

// Create a simple startup script
const startupScript = `#!/bin/bash

echo "🚀 Starting Contact Manager..."

# Check if MongoDB is running
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running. Please start MongoDB first."
    echo "   - macOS: brew services start mongodb/brew/mongodb-community"
    echo "   - Linux: sudo systemctl start mongod"
    echo "   - Windows: net start MongoDB"
    echo ""
fi

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Seed database if empty
echo "🌱 Checking if database needs seeding..."
npm run seed

# Start the application
echo "🎉 Starting the application..."
npm run dev
`;

fs.writeFileSync(path.join(__dirname, 'start.sh'), startupScript);
fs.chmodSync(path.join(__dirname, 'start.sh'), '755');
console.log('✅ Created startup script (start.sh)');

console.log('\n🎉 Setup complete!\n');
console.log('Next steps:');
console.log('1. Make sure MongoDB is running');
console.log('2. Run: npm install');
console.log('3. Run: npm run seed (to add sample data)');
console.log('4. Run: npm start or npm run dev');
console.log('5. Open: http://localhost:3000\n');

console.log('📊 Features available:');
console.log('• Contact Management with CRUD operations');
console.log('• Smart search with Fuse.js');
console.log('• Profile photo uploads');
console.log('• Analytics dashboard with charts');
console.log('• Network visualization with D3.js');
console.log('• CSV import/export');
console.log('• Spam detection and trust scoring');
console.log('• Birthday reminders and notifications');
console.log('• AI-powered insights and recommendations');
console.log('• Responsive, professional UI\n');

console.log('🔧 Configuration:');
console.log('• Edit .env file for custom settings');
console.log('• MongoDB URI, session secrets, and API keys');
console.log('• Email configuration for notifications');
console.log('• AI/ML integration endpoints ready\n');

console.log('Happy contact managing! 📇✨');