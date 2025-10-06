#!/usr/bin/env node

// Test script to verify the application setup
const fs = require('fs');
const path = require('path');

console.log('🧪 Testing Contact Management System Setup...\n');

// Check if all required files exist
const requiredFiles = [
    'package.json',
    'index.js',
    'models/contact.js',
    'routes/contacts.js',
    'views/layouts/main.ejs',
    'views/dashboard.ejs',
    'views/contacts/list.ejs',
    'views/contacts/add.ejs',
    'views/contacts/detail.ejs',
    'views/contacts/edit.ejs',
    'views/analytics.ejs',
    'views/error.ejs',
    'public/js/search.js',
    'public/js/main.js',
    'public/css/style.css',
    'seeds/sampleContacts.js',
    '.env'
];

console.log('📁 Checking required files...');
let allFilesExist = true;

requiredFiles.forEach(file => {
    if (fs.existsSync(file)) {
        console.log(`✅ ${file}`);
    } else {
        console.log(`❌ ${file} - MISSING`);
        allFilesExist = false;
    }
});

// Check package.json structure
console.log('\n📦 Checking package.json...');
try {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const requiredDeps = [
        'express', 'mongoose', 'ejs', 'express-ejs-layouts', 'multer',
        'bcryptjs', 'fuse.js', 'node-cron', 'csv-parser', 'csv-writer',
        'vcard-json', 'chart.js', 'd3', 'dotenv'
    ];
    
    requiredDeps.forEach(dep => {
        if (packageJson.dependencies && packageJson.dependencies[dep]) {
            console.log(`✅ ${dep}: ${packageJson.dependencies[dep]}`);
        } else {
            console.log(`❌ ${dep} - MISSING from dependencies`);
            allFilesExist = false;
        }
    });
} catch (error) {
    console.log('❌ Error reading package.json:', error.message);
    allFilesExist = false;
}

// Check directory structure
console.log('\n📂 Checking directory structure...');
const requiredDirs = [
    'models',
    'routes', 
    'views',
    'views/layouts',
    'views/contacts',
    'public',
    'public/js',
    'public/css',
    'public/uploads',
    'seeds'
];

requiredDirs.forEach(dir => {
    if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
        console.log(`✅ ${dir}/`);
    } else {
        console.log(`❌ ${dir}/ - MISSING or not a directory`);
        allFilesExist = false;
    }
});

// Check .env file
console.log('\n🔧 Checking environment configuration...');
try {
    const envContent = fs.readFileSync('.env', 'utf8');
    const requiredEnvVars = ['NODE_ENV', 'PORT', 'MONGODB_URI', 'SESSION_SECRET'];
    
    requiredEnvVars.forEach(envVar => {
        if (envContent.includes(envVar)) {
            console.log(`✅ ${envVar}`);
        } else {
            console.log(`❌ ${envVar} - MISSING from .env`);
            allFilesExist = false;
        }
    });
} catch (error) {
    console.log('❌ Error reading .env file:', error.message);
    allFilesExist = false;
}

// Summary
console.log('\n📊 Setup Summary:');
if (allFilesExist) {
    console.log('🎉 All required files and configurations are present!');
    console.log('\n🚀 Next steps:');
    console.log('1. Run: npm install');
    console.log('2. Start MongoDB: mongod');
    console.log('3. Seed database: npm run seed');
    console.log('4. Start app: npm start');
    console.log('5. Open: http://localhost:3000');
} else {
    console.log('❌ Some files or configurations are missing.');
    console.log('Please check the missing items above and fix them.');
}

console.log('\n📚 For detailed setup instructions, see README.md');