/**
 * One-time: create developer login accounts from unique project builder names,
 * backfill project.developerId, sync `developers` collection.
 * Does not modify users with role user, admin, agent, executive.
 *
 * Usage: npm run migrate:builders-to-developers
 */
require('../config/loadEnv');

const crypto = require('crypto');
const connectDB = require('../config/db');
const mongoose = require('mongoose');
const User = require('../models/User');
const Developer = require('../models/Developer');
const Project = require('../models/Project');

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Valid username: 3-32 [a-z0-9_] */
const slugToUsername = (raw) => {
  let s = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  if (s.length < 3) s = `${s}_bld`.replace(/^_+/, '').slice(0, 32) || 'bld';
  if (s.length < 3) s = 'bld';
  return s.slice(0, 32);
};

const randomPassword = () =>
  crypto.randomBytes(9).toString('base64url').replace(/[^a-zA-Z0-9]/g, 'x').slice(0, 14);

const syntheticPhone = () => {
  const n = `${Date.now()}`.slice(-9);
  return `9${n}`;
};

async function findFreeUsername(base) {
  let u = base;
  let n = 2;
  // eslint-disable-next-line no-await-in-loop
  while (await User.exists({ username: u })) {
    const suffix = `_${n}`;
    u = `${base}`.slice(0, 32 - suffix.length) + suffix;
    n += 1;
    if (n > 9999) throw new Error('Could not allocate username');
  }
  return u;
}

async function main() {
  await connectDB();

  const projects = await Project.find({})
    .select('_id builder developer developerId')
    .lean();

  const nameSet = new Map();
  for (const p of projects) {
    const label = String(p.builder || p.developer || '').trim();
    if (!label) continue;
    const key = label.toLowerCase();
    if (!nameSet.has(key)) nameSet.set(key, label);
  }

  const builderLabels = [...nameSet.values()];
  console.log(`Found ${builderLabels.length} unique builder names from projects.`);

  /** @type {Map<string, mongoose.Types.ObjectId>} normalized key -> developer User _id */
  const builderKeyToUserId = new Map();
  const credentials = [];

  for (const displayName of builderLabels) {
    const key = displayName.toLowerCase();

    const existingDev = await User.findOne({
      role: 'developer',
      name: new RegExp(`^${escapeRegex(displayName)}$`, 'i'),
    }).select('_id username name');

    if (existingDev) {
      builderKeyToUserId.set(key, existingDev._id);
      console.log(`Skip (already developer): ${displayName} -> @${existingDev.username || 'nousername'}`);
      continue;
    }

    let base = slugToUsername(displayName);
    base = await findFreeUsername(base);

    const plainPassword = randomPassword();
    const phone = syntheticPhone();
    const email = `${base}@builder.propz.local`;

    const doc = await User.create({
      name: displayName,
      username: base,
      password: plainPassword,
      role: 'developer',
      phone,
      email,
    });

    builderKeyToUserId.set(key, doc._id);
    credentials.push({
      name: displayName,
      username: base,
      password: plainPassword,
      userId: String(doc._id),
    });

    const withPw = await User.findById(doc._id).select('+password');
    await Developer.findOneAndUpdate(
      { username: base },
      {
        $set: {
          name: displayName,
          username: base,
          password: withPw.password,
          createdAt: doc.createdAt || new Date(),
        },
      },
      { upsert: true, setDefaultsOnInsert: true }
    );

    console.log(`Created developer: ${displayName} -> username=${base}`);
  }

  let updatedProjects = 0;
  for (const p of projects) {
    const label = String(p.builder || p.developer || '').trim();
    if (!label) continue;
    const userId = builderKeyToUserId.get(label.toLowerCase());
    if (!userId) continue;
    if (p.developerId && String(p.developerId) === String(userId)) continue;

    // eslint-disable-next-line no-await-in-loop
    await Project.updateOne(
      { _id: p._id },
      { $set: { developerId: userId } }
    );
    updatedProjects += 1;
  }

  console.log('\n--- Summary ---');
  console.log(`New developer accounts created: ${credentials.length}`);
  console.log(`Projects updated with developerId: ${updatedProjects}`);
  console.log('\n--- New credentials (save securely; rotate after first login) ---');
  console.log(JSON.stringify(credentials, null, 2));

  await mongoose.connection.close(false);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
