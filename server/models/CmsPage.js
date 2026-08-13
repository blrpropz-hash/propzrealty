const mongoose = require('mongoose');

const seoSchema = new mongoose.Schema(
  {
    title: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    keywords: { type: String, default: '', trim: true },
    ogImage: { type: String, default: '', trim: true },
    canonicalUrl: { type: String, default: '', trim: true },
    noindex: { type: Boolean, default: false },
  },
  { _id: false },
);

const versionSchema = new mongoose.Schema(
  {
    blocks: { type: [mongoose.Schema.Types.Mixed], default: [] },
    seo: { type: seoSchema, default: () => ({}) },
  },
  { _id: false },
);

/**
 * Free-form block-based CMS page (marketing/legal/blank pages that aren't StaticPage
 * or Project). Distinct from StaticPage — that model stays untouched for legacy pages.
 */
const cmsPageSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    /** Optional stable identifier for programmatic lookup (independent of slug changes). */
    key: {
      type: String,
      default: '',
      trim: true,
      index: true,
      sparse: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    template: {
      type: String,
      enum: ['blank', 'marketing', 'legal'],
      default: 'blank',
    },
    draft: { type: versionSchema, default: () => ({ blocks: [], seo: {} }) },
    published: { type: versionSchema, default: null },
    revisions: {
      type: [
        {
          snapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
          actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
          note: { type: String, default: '', trim: true },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    draftUpdatedAt: { type: Date, default: null },
    publishedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model('CmsPage', cmsPageSchema);
