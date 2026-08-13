const mongoose = require('mongoose');

const brochureDownloadSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    projectId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    projectName: {
      type: String,
      default: '',
      trim: true,
    },
    brochureUrl: {
      type: String,
      required: true,
      trim: true,
    },
    source: {
      type: String,
      default: 'Grab Lowest Cost',
      trim: true,
    },
    pageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    deviceType: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    versionKey: false,
    timestamps: true,
  },
);

module.exports = mongoose.model('BrochureDownload', brochureDownloadSchema);
