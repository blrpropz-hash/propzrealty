/**
 * One-time: remove Mahindra Blossom from MongoDB (slug: mahindra-blossom).
 * Usage: cd server && node scripts/removeMahindraBlossom.js
 */
require('../config/loadEnv');

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Project = require('../models/Project');

(async () => {
  try {
    await connectDB();
    const result = await Project.deleteMany({ slug: 'mahindra-blossom' });
    console.log(`Removed Mahindra Blossom from database: deletedCount=${result.deletedCount}`);
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
})();
