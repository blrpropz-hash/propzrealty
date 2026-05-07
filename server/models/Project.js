const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: '',
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
    },
    slug: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    locationLink: {
      type: String,
      default: '',
      trim: true,
    },
    builder: {
      type: String,
      required: [true, 'Builder is required'],
      trim: true,
    },
    // Frontend compatibility: admin UI uses `developer` field name
    developer: {
      type: String,
      default: '',
      trim: true,
    },
    area: {
      type: String,
      default: '',
      trim: true,
    },
    type: {
      type: String,
      default: 'apartment',
      trim: true,
    },
    status: {
      type: String,
      default: 'New Launch',
      trim: true,
    },
    priceRange: {
      type: String,
      required: [true, 'Price range is required'],
      trim: true,
    },
    price: {
      type: String,
      default: '',
      trim: true,
    },
    pricePerSqft: {
      type: String,
      default: '',
      trim: true,
    },
    sizes: {
      type: String,
      default: '',
      trim: true,
    },
    units: {
      type: String,
      default: '',
      trim: true,
    },
    possession: {
      type: String,
      default: '',
      trim: true,
    },
    rera: {
      type: String,
      default: '',
      trim: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    whatsapp: {
      type: String,
      default: '',
      trim: true,
    },
    // Frontend primary image + gallery
    image: {
      type: String,
      default: '',
      trim: true,
    },
    imageAlt: {
      type: String,
      default: '',
      trim: true,
    },
    gallery: {
      type: [String],
      default: [],
    },
    galleryAlts: {
      type: [String],
      default: [],
    },
    seoTitle: {
      type: String,
      default: '',
      trim: true,
    },
    seoDescription: {
      type: String,
      default: '',
      trim: true,
    },
    seoKeywords: {
      type: [String],
      default: [],
    },
    favicon: {
      type: String,
      default: '',
      trim: true,
    },
    unitConfigs: {
      type: [
        {
          type: {
            type: String,
            default: '',
            trim: true,
          },
          size: {
            type: String,
            default: '',
            trim: true,
          },
          price: {
            type: String,
            default: '',
            trim: true,
          },
        },
      ],
      default: [],
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    amenities: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      default: [],
    },
    // 360 image URL rendered directly in-app (no third-party embed required)
    virtualTour: {
      type: String,
      default: '',
      trim: true,
    },
    // Downloadable brochure PDF URL
    brochureUrl: {
      type: String,
      default: '',
      trim: true,
    },
    costSheetUrl: {
      type: String,
      default: '',
      trim: true,
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    submittedByDeveloper: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    developerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: String,
      enum: ['admin', 'developer', 'system'],
      default: 'admin',
    },
    extractedRaw: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    submittedByName: {
      type: String,
      default: '',
      trim: true,
    },
    approvalStatus: {
      type: String,
      enum: ['draft', 'approved', 'rejected'],
      default: 'approved',
    },
    approvalRemarks: {
      type: String,
      default: '',
      trim: true,
    },
    reviewedByAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    // Price history: [{date: "Mar 2025", price: "₹80 L"}, ...]
    priceHistory: {
      type: [
        {
          date: { type: String, default: '' },
          price: { type: String, default: '' },
        },
      ],
      default: [],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

// Mongoose 8+ sync document middleware: do not use `next` — it is not provided for sync hooks.
projectSchema.pre('save', function syncCanonicalFields() {
  if (!this.title && this.name) {
    this.title = this.name;
  }

  if (!this.name && this.title) {
    this.name = this.title;
  }

  if (!this.price && this.priceRange) {
    this.price = this.priceRange;
  }

  if (!this.priceRange && this.price) {
    this.priceRange = this.price;
  }

  if (!this.developerId && this.submittedByDeveloper) {
    this.developerId = this.submittedByDeveloper;
  }
});

module.exports = mongoose.model('Project', projectSchema);