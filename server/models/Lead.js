const mongoose = require('mongoose');

const SOURCE_ENUM = [
  'Chatbot',
  'Site Visit',
  'shortlist_booking',
  'Form',
  'WhatsApp',
  'Phone Call',
  'Referral',
  'Website',
  'MagicBricks',
  '99Acres',
  'Walk-in',
  'CRM',
];

/** Canonical pipeline + legacy DB values until migrated */
const STATUS_ENUM = [
  'New',
  'Contacted',
  'Site Visit Scheduled',
  'Negotiation',
  'Closed',
  'Site Visit',
  'Booked',
];

const leadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Lead name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone is required'],
      trim: true,
      match: [/^\d{10}$/, 'Phone must be exactly 10 digits'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
    },
    budget: {
      type: String,
      default: '',
      trim: true,
    },
    configuration: {
      type: String,
      default: '',
      trim: true,
    },
    location: {
      type: String,
      default: '',
      trim: true,
    },
    projectInterested: {
      type: String,
      default: '',
      trim: true,
    },
    /** Detailed marketing attribution (e.g. "Home Floating - Custom Search") */
    leadSource: {
      type: String,
      default: '',
      trim: true,
    },
    pageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    pageType: {
      type: String,
      default: '',
      trim: true,
    },
    projectId: {
      type: String,
      default: '',
      trim: true,
    },
    projectName: {
      type: String,
      default: '',
      trim: true,
    },
    deviceType: {
      type: String,
      default: '',
      trim: true,
    },
    source: {
      type: String,
      enum: SOURCE_ENUM,
      default: 'Website',
    },
    userId: {
      type: String,
      default: '',
      trim: true,
    },
    selectedProjects: {
      type: [String],
      default: [],
    },
    preferredVisitDate: {
      type: String,
      default: '',
      trim: true,
    },
    preferredVisitTime: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: STATUS_ENUM,
      default: 'New',
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    nextFollowUpAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: [
        {
          body: {
            type: String,
            required: true,
            trim: true,
          },
          createdBy: {
            type: String,
            default: '',
            trim: true,
          },
          createdAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
    },
    activityTimeline: {
      type: [
        {
          type: {
            type: String,
            default: 'update',
            trim: true,
          },
          message: {
            type: String,
            required: true,
            trim: true,
          },
          createdBy: {
            type: String,
            default: '',
            trim: true,
          },
          createdAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
    },
  },
  {
    versionKey: false,
    timestamps: true,
  }
);

leadSchema.pre('save', function migrateLegacyStatus() {
  if (this.isModified('status')) {
    if (this.status === 'Site Visit') {
      this.status = 'Site Visit Scheduled';
    } else if (this.status === 'Booked') {
      this.status = 'Negotiation';
    }
  }
});

module.exports = mongoose.model('Lead', leadSchema);
