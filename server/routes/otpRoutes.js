const express = require('express');
const crypto = require('crypto');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { otpRequestLimiter, otpRequestAccountLimiter, otpVerifyLimiter, otpVerifyAccountLimiter } = require('../middleware/rateLimiters');
const { requireRecaptcha } = require('../middleware/recaptchaMiddleware');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const { appendUserSheet } = require('../utils/googleSheets');
const { setAuthCookie } = require('../lib/authCookie');
const { isValidUsername, normalizeUsername } = require('../utils/usernameRules');
const { parseFirebaseVerifyBody, normalizePhoneDigits } = require('../utils/authInputValidation');

const router = express.Router();

const normalizePhone = (raw) => normalizePhoneDigits(raw);

const createToken = (user) =>
  jwt.sign(
    {
      id: user._id,
      role: user.role,
      email: user.email,
      username: user.username || '',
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
    { expiresIn: '2h' }
  );

const isSyntheticPlaceholderEmail = (e) =>
  typeof e === 'string' && /^\d{10}@(otp|sms)\.propz\.local$/i.test(e.trim());

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  username: user.username || '',
  phone: user.phone,
  email: isSyntheticPlaceholderEmail(user.email) ? '' : (user.email || ''),
  role: user.role,
  createdAt: user.createdAt,
});

router.post('/request', otpRequestLimiter, otpRequestAccountLimiter, async (req, res, next) => {
  try {
    return res.status(410).json({
      message: 'This endpoint is disabled. Use Firebase phone authentication from client.',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/verify', otpVerifyLimiter, otpVerifyAccountLimiter, async (req, res, next) => {
  try {
    return res.status(410).json({
      message: 'This endpoint is disabled. Use /verify-firebase.',
    });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/verify-firebase',
  otpVerifyLimiter,
  otpVerifyAccountLimiter,
  requireRecaptcha('otp_verify'),
  async (req, res, next) => {
  try {
    // mode: 'login'  → existing users only; reject if not found
    // mode: 'signup' → OTP + username + password (no email)
    // mode: undefined → legacy behaviour (upsert, random password if none)
    const parsed = parseFirebaseVerifyBody(req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: parsed.errors,
      });
    }

    const { idToken, name, phone, mode, password, username } = parsed.value;

    let admin;
    try {
      admin = getFirebaseAdmin();
    } catch (initErr) {
      console.error('[OTP] Firebase Admin init failed:', initErr.message);
      console.error('[OTP] Check FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY in server env');
      return res.status(503).json({ message: 'Authentication service unavailable. Please try again later.' });
    }

    let decoded;
    try {
      decoded = await admin.auth().verifyIdToken(String(idToken));
    } catch (firebaseErr) {
      const code = firebaseErr && firebaseErr.code ? String(firebaseErr.code) : '';
      const firebaseClientErrors = new Set([
        'auth/id-token-expired',
        'auth/argument-error',
        'auth/id-token-revoked',
        'auth/user-disabled',
        'auth/user-not-found',
        'auth/invalid-id-token',
        'auth/invalid-argument',
      ]);

      if (firebaseClientErrors.has(code)) {
        return res.status(401).json({ message: 'OTP verification failed. Please request a new code and try again.' });
      }

      console.error('Firebase verifyIdToken error:', code, firebaseErr.message);
      return res.status(503).json({ message: 'Authentication service error. Please try again shortly.' });
    }

    if (!decoded.phone_number) {
      return res.status(400).json({ message: 'Phone number missing in Firebase token' });
    }

    const normalizedPhone = normalizePhone(decoded.phone_number);
    const requestPhone = phone ? normalizePhone(phone) : '';

    if (requestPhone && requestPhone !== normalizedPhone) {
      return res.status(400).json({ message: 'Phone mismatch in verification request' });
    }

    const trimmedPassword = password ? String(password) : '';

    if (mode === 'signup' && !isValidUsername(username)) {
      return res.status(400).json({
        message: 'Username must be 3–32 characters: lowercase letters, numbers, and underscores only.',
      });
    }

    const email = `${normalizedPhone}@otp.propz.local`;
    const normalizedUsername = mode === 'signup' ? normalizeUsername(username) : '';
    const resolvedName =
      (name && String(name).trim()) ||
      String(decoded.name || '').trim() ||
      'User';

    let user = await User.findOne({ phone: normalizedPhone });
    let isNewUser = false;

    if (!user) {
      if (mode === 'login') {
        return res.status(404).json({
          message: 'No account found for this number. Please sign up first.',
          code: 'USER_NOT_FOUND',
        });
      }

      if (mode === 'signup') {
        const taken = await User.findOne({ username: normalizedUsername });
        if (taken) {
          return res.status(409).json({ message: 'Username already taken' });
        }
        user = await User.create({
          name: resolvedName,
          username: normalizedUsername,
          phone: normalizedPhone,
          email,
          password: trimmedPassword || crypto.randomBytes(18).toString('hex'),
          role: 'user',
        });
        isNewUser = true;
      } else {
        const userPassword = trimmedPassword || crypto.randomBytes(18).toString('hex');
        user = await User.create({
          name: resolvedName,
          phone: normalizedPhone,
          email,
          password: userPassword,
          role: 'user',
        });
        isNewUser = true;
      }
    } else {
      let changed = false;

      if (!user.email) {
        user.email = email;
        changed = true;
      }

      if (mode === 'signup') {
        if (user.username && user.username !== normalizedUsername) {
          return res.status(400).json({
            message: 'This mobile number is already registered. Log in with OTP instead.',
          });
        }
        const conflict = await User.findOne({ username: normalizedUsername, _id: { $ne: user._id } });
        if (conflict) {
          return res.status(409).json({ message: 'Username already taken' });
        }
        if (!user.username) {
          user.username = normalizedUsername;
          changed = true;
        }
        if (name && String(name).trim()) {
          user.name = String(name).trim();
          changed = true;
        }
        if (trimmedPassword) {
          user.password = trimmedPassword;
          changed = true;
        }
      } else if (trimmedPassword) {
        user.password = trimmedPassword;
        changed = true;
      }

      if (changed) {
        await user.save();
      }
    }

    if (isNewUser) {
      appendUserSheet({
        name: user.name,
        phone: user.phone,
        email: isSyntheticPlaceholderEmail(user.email) ? '' : (user.email || ''),
        userId: String(user._id),
      });
    }

    const sessionJwt = createToken(user);
    setAuthCookie(res, sessionJwt);
    return res.status(200).json({
      message: isNewUser ? 'Account created successfully' : 'Login successful',
      isNewUser,
      otpProofToken: createLeadOtpProofToken(normalizedPhone),
      user: sanitizeUser(user),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

