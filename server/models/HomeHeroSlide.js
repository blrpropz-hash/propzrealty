const mongoose = require('mongoose');

const homeHeroSlideSchema = new mongoose.Schema(
  {
    desktopImageUrl: { type: String, default: '', trim: true },
    mobileImageUrl: { type: String, default: '', trim: true },
    heading: { type: String, default: '', trim: true, maxlength: 200 },
    subtitle: { type: String, default: '', trim: true, maxlength: 400 },
    cta1Label: { type: String, default: 'Explore Projects', trim: true, maxlength: 60 },
    cta1Url: { type: String, default: '/projects', trim: true, maxlength: 500 },
    cta2Label: { type: String, default: 'Talk To Expert', trim: true, maxlength: 60 },
    cta2Url: { type: String, default: '/why-propz', trim: true, maxlength: 500 },
    overlayStrength: { type: Number, default: 15, min: 0, max: 100 },
    /** When false, slide shows image only (no tagline). */
    showText: { type: Boolean, default: false },
    textAlignment: {
      type: String,
      enum: ['left', 'center', 'right'],
      default: 'left',
    },
    animationType: {
      type: String,
      enum: ['fade', 'slide', 'zoom'],
      default: 'fade',
    },
    sortOrder: { type: Number, default: 0 },
    isEnabled: { type: Boolean, default: true },
    scheduleStart: { type: Date, default: null },
    scheduleEnd: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

homeHeroSlideSchema.index({ isEnabled: 1, sortOrder: 1 });

module.exports = mongoose.model('HomeHeroSlide', homeHeroSlideSchema);
