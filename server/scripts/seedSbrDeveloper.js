/**
 * Upserts the SBR GROUPS developer profile for the developer portal (/developer).
 * Login: same phone + name as configured (no OTP on developer portal — JWT only).
 *
 * Usage: npm run seed:sbr
 * Env (optional):
 *   SBR_DEVELOPER_NAME  default "SBR" (company: SBR GROUPS)
 *   SBR_DEVELOPER_PHONE default "8951615151"
 */
require('../config/loadEnv');

const crypto = require('crypto');
const connectDB = require('../config/db');
const User = require('../models/User');

const normalizePhone = (raw) => String(raw || '').replace(/\D/g, '').slice(-10);

async function main() {
  await connectDB();

  const name = String(process.env.SBR_DEVELOPER_NAME || 'SBR').trim();
  const phone = normalizePhone(process.env.SBR_DEVELOPER_PHONE || '8951615151');

  if (!/^\d{10}$/.test(phone)) {
    throw new Error('SBR_DEVELOPER_PHONE must normalize to exactly 10 digits');
  }

  if (!name) {
    throw new Error('SBR_DEVELOPER_NAME is required');
  }

  const email = `${phone}@developer.propz.local`;
  let existing = await User.findOne({ phone });
  if (!existing) {
    existing = await User.findOne({ email });
  }

  if (existing) {
    existing.name = name;
    existing.phone = phone;
    existing.email = email;
    existing.role = 'developer';
    await existing.save();
    console.log(`SBR developer updated: ${name} · ${phone} · ${email}`);
    return;
  }

  await User.create({
    name,
    phone,
    email,
    password: crypto.randomBytes(18).toString('hex'),
    role: 'developer',
  });

  console.log(`SBR developer created: ${name} · ${phone} · ${email}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
