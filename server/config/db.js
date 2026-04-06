const mongoose = require('mongoose');
const { getMongoUri } = require('./env');

const connectDB = async () => {
  const mongoUri = getMongoUri();

  if (!mongoUri) {
    throw new Error('Missing MONGO_URI (or MONGODB_URI) in environment');
  }

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log('MongoDB connected');
};

module.exports = connectDB;