const mongoose = require('mongoose');

const blogPostSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    title: { type: String, required: true, trim: true },
    excerpt: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    seoTitle: { type: String, default: '', trim: true },
    seoDescription: { type: String, default: '', trim: true },
    seoKeywords: { type: String, default: '', trim: true },
    featuredImage: { type: String, default: '', trim: true },
    author: { type: String, default: 'Sumit K', trim: true },
    expertTitle: { type: String, default: 'Founder & CEO, Propz Realty', trim: true },
    projectSlug: { type: String, default: '', trim: true },
    projectUrl: { type: String, default: '', trim: true },
    isPublished: { type: Boolean, default: true },
    publishedAt: { type: Date, default: Date.now },
    sortOrder: { type: Number, default: 0 },
    /**
     * Enterprise CMS opt-in (additive — `content` above stays the source of truth
     * unless bodyMode is switched to 'blocks'). See lib/cms/contentBlockSchema.js.
     */
    bodyMode: { type: String, enum: ['markdown', 'blocks'], default: 'markdown' },
    bodyBlocks: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true, versionKey: false },
);

blogPostSchema.index({ isPublished: 1, publishedAt: -1 });
// slug uniqueness already comes from `unique: true` on the field above

module.exports = mongoose.model('BlogPost', blogPostSchema);
