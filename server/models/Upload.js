const mongoose = require('mongoose');
const { MEDIA_TYPES } = require('../lib/mediaTypes');

const uploadSchema = new mongoose.Schema(
  {
    fileName: {
      type: String,
      required: [true, 'fileName is required'],
      trim: true,
    },
    fileUrl: {
      type: String,
      required: [true, 'fileUrl is required'],
      trim: true,
      index: true,
    },
    /** MIME type (legacy field name kept for backward compatibility). */
    type: {
      type: String,
      required: [true, 'type is required'],
      trim: true,
    },
    altText: {
      type: String,
      default: '',
      trim: true,
    },
    /** Display title (defaults to original filename). */
    title: {
      type: String,
      default: '',
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    folder: {
      type: String,
      default: 'general',
      trim: true,
      index: true,
    },
    /** Catalog category: image | video | document | brochure | logo | icon */
    mediaType: {
      type: String,
      enum: MEDIA_TYPES,
      default: 'image',
      index: true,
    },
    originalName: {
      type: String,
      default: '',
      trim: true,
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    width: {
      type: Number,
      default: null,
    },
    height: {
      type: Number,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  },
);

uploadSchema.index({ mediaType: 1, createdAt: -1 });
uploadSchema.index({ folder: 1, createdAt: -1 });

module.exports = mongoose.model('Upload', uploadSchema);
