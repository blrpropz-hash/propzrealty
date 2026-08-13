const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    /** Unique login handle (lowercase a-z, 0-9, underscore). Optional for legacy OTP-only users. */
    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9_]{3,32}$/, 'Invalid username'],
    },
    phone: {
      type: String,
      required: [true, 'Phone is required'],
      trim: true,
    },
    /** Real inbox optional; phone-only users get a synthetic placeholder for uniqueness. */
    email: {
      type: String,
      required: false,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin', 'agent', 'developer'],
      default: 'user',
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    lockUntil: {
      type: Date,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    adminMfaEnabled: {
      type: Boolean,
      default: false,
    },
    adminMfaSecret: {
      type: String,
      default: '',
      select: false,
    },
    adminMfaTempSecret: {
      type: String,
      default: '',
      select: false,
    },
    adminMfaTempExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    adminMfaBackupCodes: {
      type: [String],
      default: [],
      select: false,
    },
    shortlist: {
      type: [String],
      default: [],
    },
    savedSearches: {
      type: [
        {
          name: {
            type: String,
            required: true,
            trim: true,
          },
          filters: {
            type: {
              type: String,
              default: 'all',
              trim: true,
            },
            status: {
              type: String,
              default: 'all',
              trim: true,
            },
            area: {
              type: String,
              default: 'all',
              trim: true,
            },
            bhk: {
              type: String,
              default: 'all',
              trim: true,
            },
            possession: {
              type: String,
              default: 'all',
              trim: true,
            },
            searchQuery: {
              type: String,
              default: '',
              trim: true,
            },
            priceMin: {
              type: Number,
              default: 0,
            },
            priceMax: {
              type: Number,
              default: 500,
            },
          },
          createdAt: {
            type: Date,
            default: Date.now,
          },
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

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) {
    return;
  }

  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.password);
};

userSchema.methods.isLoginLocked = function isLoginLocked() {
  return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
};

userSchema.methods.registerFailedLoginAttempt = async function registerFailedLoginAttempt() {
  const { rateLimitConfig } = require('../config/rateLimitConfig');
  const MAX_ATTEMPTS = rateLimitConfig.AUTH_LOCKOUT_MAX_ATTEMPTS;
  const LOCK_MS = rateLimitConfig.AUTH_LOCKOUT_MS;

  this.failedLoginAttempts = (Number(this.failedLoginAttempts) || 0) + 1;
  if (this.failedLoginAttempts >= MAX_ATTEMPTS) {
    this.lockUntil = new Date(Date.now() + LOCK_MS);
    this.failedLoginAttempts = 0;
  }
  await this.save();
};

userSchema.methods.clearLoginLockState = async function clearLoginLockState() {
  this.failedLoginAttempts = 0;
  this.lockUntil = null;
  this.lastLoginAt = new Date();
  await this.save();
};

userSchema.methods.isAdminMfaTempValid = function isAdminMfaTempValid() {
  if (!this.adminMfaTempSecret || !this.adminMfaTempExpiresAt) return false;
  return this.adminMfaTempExpiresAt.getTime() > Date.now();
};

userSchema.methods.setAdminBackupCodes = function setAdminBackupCodes(codes = []) {
  const hashed = codes
    .map((code) => String(code || '').trim())
    .filter(Boolean)
    .map((code) => crypto.createHash('sha256').update(code).digest('hex'));
  this.adminMfaBackupCodes = [...new Set(hashed)];
};

userSchema.methods.consumeAdminBackupCode = function consumeAdminBackupCode(code) {
  const normalized = String(code || '').trim();
  if (!normalized) return false;
  const hash = crypto.createHash('sha256').update(normalized).digest('hex');
  const index = (this.adminMfaBackupCodes || []).indexOf(hash);
  if (index === -1) return false;
  this.adminMfaBackupCodes.splice(index, 1);
  return true;
};

module.exports = mongoose.model('User', userSchema);