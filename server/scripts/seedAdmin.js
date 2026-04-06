require('../config/loadEnv');

const connectDB = require('../config/db');
const User = require('../models/User');

const required = (key) => {
  const value = process.env[key];
  if (!value || !String(value).trim()) {
    throw new Error(`Missing ${key} in environment`);
  }
  return String(value).trim();
};

const assertStrongAdminPassword = (password) => {
  const insecurePasswords = new Set(['admin123', 'ChangeMe123!', 'propz@2026']);

  if (password.length < 12 || insecurePasswords.has(password)) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters and not use a default value');
  }
};

async function main() {
  await connectDB();

  const email = required('ADMIN_EMAIL').toLowerCase();
  const password = required('ADMIN_PASSWORD');
  assertStrongAdminPassword(password);
  const name = process.env.ADMIN_NAME ? String(process.env.ADMIN_NAME).trim() : 'Admin';
  const phone = process.env.ADMIN_PHONE ? String(process.env.ADMIN_PHONE).trim() : '0000000000';
  const resetPassword = String(process.env.ADMIN_RESET_PASSWORD || '').toLowerCase() === 'true';

  const existing = await User.findOne({ email });
  if (existing) {
    if (resetPassword) {
      existing.password = password;
    }
    if (existing.role !== 'admin') {
      existing.role = 'admin';
    }

    if (resetPassword || existing.isModified('role')) {
      await existing.save();
    }

    console.log(`Admin already exists: ${email}`);
    return;
  }

  await User.create({
    name,
    phone,
    email,
    password,
    role: 'admin',
  });

  console.log(`Admin created: ${email}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });

