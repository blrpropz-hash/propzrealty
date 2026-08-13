const mongoose = require('mongoose');

const pageVisitSchema = new mongoose.Schema(
  {
    path: { type: String, default: '/', trim: true, maxlength: 500 },
    pageUrl: { type: String, default: '', trim: true, maxlength: 2000 },
    referrer: { type: String, default: '', trim: true, maxlength: 2000 },
    userAgent: { type: String, default: '', trim: true, maxlength: 2000 },
    ipAddress: { type: String, default: '', trim: true, maxlength: 64 },
    sessionId: { type: String, default: '', trim: true, maxlength: 120, index: true },
    durationSeconds: { type: Number, default: 0, min: 0 },
    isAuthenticated: { type: Boolean, default: false },
    userName: { type: String, default: 'Guest', trim: true, maxlength: 120 },
    phone: { type: String, default: '', trim: true, maxlength: 20 },
  },
  { timestamps: true, versionKey: false },
);

pageVisitSchema.index({ createdAt: -1 });
pageVisitSchema.index({ ipAddress: 1, createdAt: -1 });
pageVisitSchema.index({ isAuthenticated: 1, createdAt: -1 });

module.exports = mongoose.model('PageVisit', pageVisitSchema);
