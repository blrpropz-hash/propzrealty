/**
 * Sets new random passwords for all users with role=developer.
 * Writes plaintext credentials to scripts/output/ (gitignored).
 *
 * Usage: npm run reset:developer-passwords
 */
require('../config/loadEnv');

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const connectDB = require('../config/db');
const mongoose = require('mongoose');
const User = require('../models/User');
const Developer = require('../models/Developer');

const randomPassword = () =>
  crypto.randomBytes(10).toString('base64url').replace(/[^a-zA-Z0-9]/g, 'x').slice(0, 16);

async function main() {
  await connectDB();

  const developers = await User.find({ role: 'developer' }).sort({ name: 1 });
  const out = [];

  for (const u of developers) {
    const plain = randomPassword();
    u.password = plain;
    await u.save();

    const withPw = await User.findById(u._id).select('+password');
    await Developer.findOneAndUpdate(
      { username: u.username },
      {
        $set: {
          name: u.name,
          username: u.username,
          password: withPw.password,
        },
      },
      { upsert: true, setDefaultsOnInsert: true }
    );

    out.push({
      name: u.name,
      username: u.username,
      password: plain,
      userId: String(u._id),
    });
  }

  const dir = path.join(__dirname, 'output');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `developer-credentials-${Date.now()}.json`);
  fs.writeFileSync(file, `${JSON.stringify(out, null, 2)}\n`, 'utf8');

  console.log(`Reset ${out.length} developer password(s).`);
  console.log(`Saved: ${file}`);

  await mongoose.connection.close(false);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
