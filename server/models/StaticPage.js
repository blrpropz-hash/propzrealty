const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, default: '', trim: true },
    alt: { type: String, default: '', trim: true },
    key: { type: String, default: '', trim: true },
  },
  { _id: false },
);

const contentSchema = new mongoose.Schema(
  {
    title: { type: String, default: '', trim: true },
    subtitle: { type: String, default: '', trim: true },
    eyebrow: { type: String, default: '', trim: true },
    body: { type: String, default: '' },
    heroImageUrl: { type: String, default: '', trim: true },
    images: { type: [imageSchema], default: [] },
    ctaText: { type: String, default: '', trim: true },
    ctaLink: { type: String, default: '', trim: true },
    bookingTitle: { type: String, default: '', trim: true },
    bookingSubtitle: { type: String, default: '', trim: true },
    seoTitle: { type: String, default: '', trim: true },
    seoDescription: { type: String, default: '', trim: true },
    ogImage: { type: String, default: '', trim: true },
    canonicalUrl: { type: String, default: '', trim: true },
    noindex: { type: Boolean, default: false },
  },
  { _id: false },
);

const blockSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    headingLevel: { type: String, default: 'h2' },
    eyebrow: { type: String, default: '' },
    title: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    body: { type: String, default: '' },
    bodyFormat: { type: String, enum: ['markdown', 'html'], default: 'markdown' },
    props: { type: mongoose.Schema.Types.Mixed, default: {} },
    style: { type: mongoose.Schema.Types.Mixed, default: {} },
    visibility: { type: mongoose.Schema.Types.Mixed, default: {} },
    version: { type: Number, default: 1 },
  },
  { _id: false },
);

const staticPageSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    /** draft | published | archived */
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    layoutMode: { type: String, enum: ['simple', 'blocks'], default: 'simple' },
    draft: { type: contentSchema, default: () => ({}) },
    published: { type: contentSchema, default: null },
    draftBlocks: { type: [blockSchema], default: [] },
    publishedBlocks: { type: [blockSchema], default: null },
    draftUpdatedAt: { type: Date, default: null },
    publishedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model('StaticPage', staticPageSchema);
