const mongoose = require('mongoose');

/**
 * Audit trail for the hybrid content-import pipeline (heuristics + Claude fallback).
 * Preview calls are recorded as 'previewed'; only apply calls write to the target doc.
 */
const importJobSchema = new mongoose.Schema(
  {
    sourceType: {
      type: String,
      enum: ['html', 'file', 'googleDoc'],
      required: true,
    },
    targetType: {
      type: String,
      enum: ['project', 'blog'],
      required: true,
      index: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ['previewed', 'applied', 'failed'],
      default: 'previewed',
    },
    report: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    changedFields: {
      type: [String],
      default: [],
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

importJobSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });

module.exports = mongoose.model('ImportJob', importJobSchema);
