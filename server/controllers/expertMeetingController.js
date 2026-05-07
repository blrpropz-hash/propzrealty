const jwt = require('jsonwebtoken');
const ExpertMeeting = require('../models/ExpertMeeting');
const { appendExpertMeetingSheet } = require('../utils/googleSheets');
const { logUserActivity } = require('../utils/activityLogger');

const SOURCE = 'Website - Expert CTA';
const PHONE_REGEX = /^\d{10}$/;
const DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const normalizePhone = (raw) => String(raw || '').replace(/\D/g, '').slice(-10);

const toIstDateTime = (isoString) => {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  const hh = parts.find((p) => p.type === 'hour')?.value;
  const mm = parts.find((p) => p.type === 'minute')?.value;
  if (!y || !m || !d || !hh || !mm) return null;
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` };
};

const toIstNow = () => {
  const now = new Date();
  return toIstDateTime(now.toISOString());
};

const normalizeDateValue = (value) => {
  const s = String(value || '').trim();
  if (!s) return '';
  if (DATE_REGEX.test(s)) return s;
  const parsed = toIstDateTime(s);
  return parsed?.date || '';
};

const normalizeTimeValue = (value) => {
  const s = String(value || '').trim();
  if (!s) return '';
  if (TIME_REGEX.test(s)) return s;

  // Examples: "6:00pm - 6:30pm", "6:00 PM", "18:00"
  const start = s.split('-')[0].trim();
  const m12 = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(start);
  if (m12) {
    let h = parseInt(m12[1], 10);
    const min = m12[2];
    const ap = m12[3].toLowerCase();
    if (ap === 'pm' && h < 12) h += 12;
    if (ap === 'am' && h === 12) h = 0;
    const hh = String(h).padStart(2, '0');
    return `${hh}:${min}`;
  }
  const m24 = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(start);
  if (m24) {
    const hh = String(parseInt(m24[1], 10)).padStart(2, '0');
    return `${hh}:${m24[2]}`;
  }
  return '';
};

const ensureMeetingDateTime = (derivedDate, derivedTime, fallbackDate, fallbackTime) => {
  const normalizedDate =
    normalizeDateValue(derivedDate) ||
    normalizeDateValue(fallbackDate);
  const normalizedTime =
    normalizeTimeValue(derivedTime) ||
    normalizeTimeValue(fallbackTime);

  if (normalizedDate && normalizedTime) {
    return { date: normalizedDate, time: normalizedTime, usedFallback: false };
  }

  const nowIst = toIstNow();
  return {
    date: normalizedDate || nowIst?.date || '',
    time: normalizedTime || nowIst?.time || '00:00',
    usedFallback: true,
  };
};

const requireOtpProof = (reqPhone, req) => {
  const headerToken = String(req.headers['x-otp-proof-token'] || '').trim();
  const bodyToken = String(req.body?.otpProofToken || '').trim();
  const token = headerToken || bodyToken;
  if (!token) {
    return { ok: false, message: 'OTP verification token is required' };
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!decoded || decoded.purpose !== 'lead-create' || !decoded.phone) {
      return { ok: false, message: 'Invalid OTP verification token' };
    }
    if (normalizePhone(decoded.phone) !== normalizePhone(reqPhone)) {
      return { ok: false, message: 'Phone mismatch with OTP verification token' };
    }
    return { ok: true };
  } catch (_err) {
    return { ok: false, message: 'OTP verification has expired. Please verify again.' };
  }
};

const hasVerifiedLoggedInUser = (req, reqPhone) => {
  const u = req.user;
  if (!u) return false;
  if (String(u.role || '') === 'admin') return false;
  const userPhone = normalizePhone(u.phone);
  return Boolean(userPhone && userPhone === normalizePhone(reqPhone));
};

const fetchCalendlyResource = async (uri) => {
  const token = String(process.env.CALENDLY_PERSONAL_ACCESS_TOKEN || '').trim();
  if (!token || !uri) return null;
  const res = await fetch(uri, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Calendly API error (${res.status}): ${text.slice(0, 200)}`);
  }
  return res.json();
};

const deriveCalendlyData = async (inviteeUri, eventUri, fallbackDate, fallbackTime, fallbackMeetingLink) => {
  let date = String(fallbackDate || '').trim();
  let time = String(fallbackTime || '').trim();
  let meetingLink = String(fallbackMeetingLink || '').trim();
  const metadata = {};

  try {
    const inviteeData = inviteeUri ? await fetchCalendlyResource(inviteeUri) : null;
    if (inviteeData?.resource) {
      metadata.invitee = inviteeData.resource;
      const inviteeStart = inviteeData.resource.start_time;
      if (inviteeStart) {
        const ist = toIstDateTime(inviteeStart);
        if (ist) {
          date = ist.date;
          time = ist.time;
        }
      }
    }

    const resolvedEventUri = eventUri || inviteeData?.resource?.event || '';
    const eventData = resolvedEventUri ? await fetchCalendlyResource(resolvedEventUri) : null;
    if (eventData?.resource) {
      metadata.event = eventData.resource;
      const eventStart = eventData.resource.start_time;
      if (eventStart) {
        const ist = toIstDateTime(eventStart);
        if (ist) {
          date = ist.date;
          time = ist.time;
        }
      }
      const location = eventData.resource.location || {};
      const joinUrl = location.join_url || location.location || '';
      if (joinUrl && !meetingLink) {
        meetingLink = String(joinUrl);
      }
    }
  } catch (err) {
    metadata.calendlyError = err?.message || String(err);
  }

  return { date, time, meetingLink, metadata };
};

const createExpertMeeting = async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const phone = normalizePhone(req.body?.phone);
    const inviteeUri = String(req.body?.calendlyInviteeUri || '').trim();
    const eventUri = String(req.body?.calendlyEventUri || '').trim();
    const fallbackMeetingLink = String(req.body?.meetingLink || '').trim();
    const fallbackDate = String(req.body?.meetingDate || '').trim();
    const fallbackTime = String(req.body?.meetingTime || '').trim();

    if (!name) return res.status(400).json({ message: 'Name is required' });
    if (!PHONE_REGEX.test(phone)) return res.status(400).json({ message: 'Phone number must be exactly 10 digits' });

    if (!hasVerifiedLoggedInUser(req, phone)) {
      const otpProof = requireOtpProof(phone, req);
      if (!otpProof.ok) return res.status(401).json({ message: otpProof.message });
    }

    const derived = await deriveCalendlyData(
      inviteeUri,
      eventUri,
      fallbackDate,
      fallbackTime,
      fallbackMeetingLink
    );

    const finalized = ensureMeetingDateTime(
      derived.date,
      derived.time,
      fallbackDate,
      fallbackTime
    );

    const duplicate = await ExpertMeeting.findOne({
      phone,
      meetingDate: finalized.date,
      meetingTime: finalized.time,
    }).select('_id');
    if (duplicate) {
      return res.status(409).json({ message: 'Meeting already booked for this phone and time slot' });
    }

    const meeting = await ExpertMeeting.create({
      name,
      phone,
      meetingDate: finalized.date,
      meetingTime: finalized.time,
      meetingLink: derived.meetingLink,
      source: SOURCE,
      calendlyEventUri: eventUri,
      calendlyInviteeUri: inviteeUri,
      metadata: {
        ...derived.metadata,
        slotFallbackUsed: finalized.usedFallback,
      },
    });

    await appendExpertMeetingSheet({
      name: meeting.name,
      phone: meeting.phone,
      meetingDate: meeting.meetingDate,
      meetingTime: meeting.meetingTime,
      meetingLink: meeting.meetingLink,
      source: meeting.source,
      meetingId: String(meeting._id),
    });

    await logUserActivity({
      req,
      action: 'expert-meeting.booked',
      entityType: 'expert-meeting',
      entityId: String(meeting._id),
      entityName: meeting.name,
      details: `Expert meeting booked for ${meeting.name} on ${meeting.meetingDate} at ${meeting.meetingTime}`,
      metadata: {
        phone: meeting.phone,
        meetingDate: meeting.meetingDate,
        meetingTime: meeting.meetingTime,
        calendlyInviteeUri: meeting.calendlyInviteeUri,
        calendlyEventUri: meeting.calendlyEventUri,
      },
    });

    return res.status(201).json({
      message: 'Expert meeting booked successfully',
      data: {
        _id: String(meeting._id),
        name: meeting.name,
        phone: meeting.phone,
        meetingDate: meeting.meetingDate,
        meetingTime: meeting.meetingTime,
        source: meeting.source,
        createdAt: meeting.createdAt,
      },
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: 'This meeting slot is already booked for this number' });
    }
    return next(err);
  }
};

module.exports = {
  createExpertMeeting,
};
