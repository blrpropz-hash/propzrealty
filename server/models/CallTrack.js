const mongoose = require('mongoose');

const CTA_TYPES = ['call', 'whatsapp', 'book-visit', 'chatbot', 'other'];

const callTrackSchema = new mongoose.Schema(
  {
    project: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    /** Type of CTA that was clicked */
    ctaType: {
      type: String,
      enum: CTA_TYPES,
      default: 'other',
    },
    /** Client-reported click time */
    clientTime: {
      type: Date,
    },
    pageUrl: {
      type: String,
      default: '',
      maxlength: 2000,
    },
    userAgent: {
      type: String,
      default: '',
      maxlength: 2000,
    },
    /** Phone number of the user who clicked (if logged in or provided) */
    phone: {
      type: String,
      default: '',
      maxlength: 20,
    },
    ipAddress: {
      type: String,
      default: '',
      trim: true,
      maxlength: 64,
    },
  },
  { timestamps: true }
);

callTrackSchema.index({ createdAt: -1 });

module.exports = mongoose.model('CallTrack', callTrackSchema);
