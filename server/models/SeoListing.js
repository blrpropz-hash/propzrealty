const mongoose = require('mongoose');

const seoListingSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    bhk: { type: String, default: null, trim: true },
    propertyType: { type: String, required: true, trim: true, default: 'apartment' },
    areaSlug: { type: String, default: null, trim: true },
    areaLabel: { type: String, default: null, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    h1: { type: String, required: true, trim: true },
    intro: { type: String, required: true, trim: true },
    canonicalUrl: { type: String, required: true, trim: true },
    seoKeywords: { type: String, default: '', trim: true },
    isPublished: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

seoListingSchema.index({ isPublished: 1, sortOrder: 1 });
seoListingSchema.index({ featured: 1 });

module.exports = mongoose.model('SeoListing', seoListingSchema);
