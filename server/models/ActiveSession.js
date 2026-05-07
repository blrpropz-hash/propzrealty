const mongoose = require('mongoose');

const activeSessionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    userName: {
      type: String,
      default: '',
      trim: true,
    },
    role: {
      type: String,
      enum: ['guest', 'user', 'admin', 'agent', 'developer'],
      default: 'guest',
      index: true,
    },
    currentPath: {
      type: String,
      default: '/',
      trim: true,
    },
    ipAddress: {
      type: String,
      default: '',
      trim: true,
    },
    userAgent: {
      type: String,
      default: '',
      trim: true,
    },
    isAuthenticated: {
      type: Boolean,
      default: false,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    versionKey: false,
  }
);

activeSessionSchema.index({ role: 1, lastSeenAt: -1 });

module.exports = mongoose.model('ActiveSession', activeSessionSchema);
