const mongoose = require('mongoose');

/**
 * Point-in-time snapshot for CMS rollback/audit — project layouts, CmsPages,
 * blog bodyBlocks, and the homepage builder.
 */
const pageRevisionSchema = new mongoose.Schema(
  {
    targetType: {
      type: String,
      enum: ['projectLayout', 'cmsPage', 'blog', 'homepage'],
      required: true,
      index: true,
    },
    /** Mongo id for project/cmsPage/blog targets; omitted for the homepage singleton. */
    targetId: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    snapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    note: { type: String, default: '', trim: true },
  },
  { timestamps: true, versionKey: false },
);

pageRevisionSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });

module.exports = mongoose.model('PageRevision', pageRevisionSchema);
