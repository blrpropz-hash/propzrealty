const mongoose = require('mongoose');

const expertMeetingSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [/^\d{10}$/, 'Phone must be exactly 10 digits'],
      index: true,
    },
    meetingDate: {
      type: String, // YYYY-MM-DD
      required: true,
      trim: true,
      index: true,
    },
    meetingTime: {
      type: String, // HH:mm
      required: true,
      trim: true,
    },
    meetingLink: {
      type: String,
      default: '',
      trim: true,
    },
    source: {
      type: String,
      default: 'Website - Expert CTA',
      trim: true,
    },
    calendlyEventUri: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    calendlyInviteeUri: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    metadata: {
      type: Object,
      default: {},
    },
  },
  {
    versionKey: false,
    timestamps: true,
  }
);

expertMeetingSchema.index(
  { phone: 1, meetingDate: 1, meetingTime: 1 },
  { unique: true, name: 'uniq_phone_meeting_slot' }
);

expertMeetingSchema.index(
  { calendlyInviteeUri: 1 },
  {
    unique: true,
    sparse: true,
    partialFilterExpression: { calendlyInviteeUri: { $type: 'string', $ne: '' } },
    name: 'uniq_calendly_invitee_uri',
  }
);

module.exports = mongoose.model('ExpertMeeting', expertMeetingSchema);
