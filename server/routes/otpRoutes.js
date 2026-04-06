const express = require('express');
const crypto = require('crypto');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { otpRequestLimiter, otpVerifyLimiter } = require('../middleware/rateLimiters');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const { shouldExposeDevOtp } = require('../config/env');

const router = express.Router();

const normalizePhone = (raw) => String(raw || '').replace(/\D/g, '').slice(-10);

const createToken = (user) =>
  jwt.sign(
    {
      id: user._id,
      role: user.role,
      email: user.email,
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

const createLeadOtpProofToken = (phone) =>
  jwt.sign(
    {
      purpose: 'lead-create',
      phone: normalizePhone(phone),
    },
    process.env.JWT_SECRET,
    { expiresIn: '10m' }
  );

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  phone: user.phone,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

router.post('/request', otpRequestLimiter, async (req, res, next) => {
  try {
    return res.status(410).json({
      message: 'This endpoint is disabled. Use Firebase phone authentication from client.',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/verify', otpVerifyLimiter, async (req, res, next) => {
  try {
    return res.status(410).json({
      message: 'This endpoint is disabled. Use /verify-firebase.',
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * Development only: verify phone + fixed dummy OTP (no Firebase SMS).
 * Enable with ALLOW_DEV_OTP=true (non-production).
 */
router.post('/dev-login', otpVerifyLimiter, async (req, res, next) => {
  try {
    if (!shouldExposeDevOtp()) {
      return res.status(403).json({
        message:
          'Dev OTP is disabled. Use NODE_ENV=development (not production), set ALLOW_DEV_OTP=true or BYPASS_OTP=true in server/.env, then restart the API.',
      });
    }

    const { phone, name, otp } = req.body || {};
    const normalizedPhone = normalizePhone(phone);
    const expectedOtp = String(process.env.DEV_DUMMY_OTP || '123456').trim();

    if (!/^\d{10}$/.test(normalizedPhone)) {
      return res.status(400).json({ message: 'Phone number must be exactly 10 digits' });
    }

    if (!String(otp || '').trim()) {
      return res.status(400).json({ message: 'OTP is required' });
    }

    if (String(otp).trim() !== expectedOtp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    const email = `${normalizedPhone}@otp.propz.local`;
    let user = await User.findOne({ phone: normalizedPhone });

    if (!user) {
      const randomPassword = crypto.randomBytes(18).toString('hex');
      user = await User.create({
        name: String(name || 'User').trim() || 'User',
        phone: normalizedPhone,
        email,
        password: randomPassword,
        role: 'user',
      });
    } else {
      let changed = false;

      if (!user.email) {
        user.email = email;
        changed = true;
      }

      if (name && String(name).trim() && String(name).trim() !== user.name) {
        user.name = String(name).trim();
        changed = true;
      }

      if (changed) {
        await user.save();
      }
    }

    return res.status(200).json({
      message: 'Login successful (dev dummy OTP)',
      token: createToken(user),
      otpProofToken: createLeadOtpProofToken(normalizedPhone),
      user: sanitizeUser(user),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/verify-firebase', otpVerifyLimiter, async (req, res, next) => {
  try {
    const { idToken, name, phone } = req.body || {};

    if (!idToken) {
      return res.status(400).json({ message: 'idToken is required' });
    }

    const admin = getFirebaseAdmin();
    const decoded = await admin.auth().verifyIdToken(String(idToken));

    if (!decoded.phone_number) {
      return res.status(400).json({ message: 'Phone number missing in Firebase token' });
    }

    const normalizedPhone = normalizePhone(decoded.phone_number);
    const requestPhone = normalizePhone(phone);

    if (requestPhone && requestPhone !== normalizedPhone) {
      return res.status(400).json({ message: 'Phone mismatch in verification request' });
    }

    const email = `${normalizedPhone}@otp.propz.local`;
    let user = await User.findOne({ phone: normalizedPhone });

    if (!user) {
      const randomPassword = crypto.randomBytes(18).toString('hex');
      user = await User.create({
        name: String(name || decoded.name || 'User').trim() || 'User',
        phone: normalizedPhone,
        email,
        password: randomPassword,
        role: 'user',
      });
    } else {
      let changed = false;

      if (!user.email) {
        user.email = email;
        changed = true;
      }

      if (name && String(name).trim() && String(name).trim() !== user.name) {
        user.name = String(name).trim();
        changed = true;
      }

      if (changed) {
        await user.save();
      }
    }

    return res.status(200).json({
      message: 'Login successful',
      token: createToken(user),
      otpProofToken: createLeadOtpProofToken(normalizedPhone),
      user: sanitizeUser(user),
    });
  } catch (err) {
    if (err && (err.code === 'auth/id-token-expired' || err.code === 'auth/argument-error')) {
      return res.status(401).json({ message: 'Invalid or expired Firebase token' });
    }

    return next(err);
  }
});

module.exports = router;

