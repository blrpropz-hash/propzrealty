const mongoose = require('mongoose');

const callTrackSchema = new mongoose.Schema(
  {
    project: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    /** Client-reported click time (from sendBeacon payload) */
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
    /** Best-effort IP (may be proxy) */
    ip: {
      type: String,
      default: '',
      maxlength: 200,
    },
  },
  { timestamps: true }
);

callTrackSchema.index({ createdAt: -1 });

module.exports = mongoose.model('CallTrack', callTrackSchema);
