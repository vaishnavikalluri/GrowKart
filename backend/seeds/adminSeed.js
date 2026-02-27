const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config();

// Admin credentials - hardcoded
const ADMIN_CREDENTIALS = {
  name: 'GrowKart Admin',
  email: 'admin@growkart.com',
  password: 'Admin@123456',
  phone: '9999999999',
  role: 'admin',
  isEmailVerified: true,
  isPhoneVerified: true
};

// Connect to database
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('MongoDB connected for seeding...');
  } catch (error) {
    console.error('Error connecting to MongoDB:', error.message);
    process.exit(1);
  }
};

// Seed admin user
const seedAdmin = async () => {
  try {
    await connectDB();

    // Check if admin already exists
    const existingAdmin = await User.findOne({ role: 'admin' });
    
    if (existingAdmin) {
      console.log('❌ Admin user already exists!');
      console.log('Admin email:', existingAdmin.email);
      process.exit(0);
    }

    // Create admin user
    const admin = await User.create(ADMIN_CREDENTIALS);

    console.log('✅ Admin user created successfully!');
    console.log('═══════════════════════════════════');
    console.log('📧 Email:', ADMIN_CREDENTIALS.email);
    console.log('🔑 Password:', ADMIN_CREDENTIALS.password);
    console.log('═══════════════════════════════════');
    console.log('⚠️  Please change the password after first login!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding admin:', error.message);
    process.exit(1);
  }
};

// Run seed
seedAdmin();
