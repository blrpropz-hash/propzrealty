const mongoose = require('mongoose');

const siteSettingsSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: 'singleton',
    },
    logoUrl: {
      type: String,
      default: '',
      trim: true,
    },
    siteName: {
      type: String,
      default: 'Propz Realty',
      trim: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
    _id: false,
  }
);

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);
