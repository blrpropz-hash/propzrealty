require('../config/loadEnv');

const connectDB = require('../config/db');
const User = require('../models/User');

const createAdmin = async () => {
  try {
    await connectDB();

    const name = (process.env.ADMIN_NAME || 'Admin').trim();
    const phone = (process.env.ADMIN_PHONE || '9999999999').trim();
    const email = (process.env.ADMIN_EMAIL || 'admin@propz.in').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || 'ChangeMe123!';

    if (password.length < 12 || ['admin123', 'ChangeMe123!', 'propz@2026'].includes(password)) {
      throw new Error('ADMIN_PASSWORD must be at least 12 characters and not use a default value');
    }

    if (!name || !phone || !email || password.length < 6) {
      throw new Error('Invalid admin seed configuration');
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log('Admin already exists');
      return;
    }

    // Uses schema pre-save hook to hash password
    await User.create({
      name,
      phone,
      email,
      password,
      role: 'admin',
    });

    console.log('Admin user created successfully');
  } catch (error) {
    console.error('Failed to create admin:', error.message);
    process.exitCode = 1;
  } finally {
    const mongoose = require('mongoose');
    await mongoose.connection.close();
  }
};

createAdmin();