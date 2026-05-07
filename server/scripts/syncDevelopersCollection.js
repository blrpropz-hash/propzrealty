require('../config/loadEnv');

const connectDB = require('../config/db');
const User = require('../models/User');
const Developer = require('../models/Developer');

async function main() {
  await connectDB();

  const userDevelopers = await User.find({ role: 'developer' }).select('name username password createdAt');
  let upserted = 0;

  for (const userDev of userDevelopers) {
    const username = String(userDev.username || '').trim().toLowerCase();
    if (!username) continue;

    await Developer.findOneAndUpdate(
      { username },
      {
        $set: {
          name: userDev.name || username,
          username,
          password: userDev.password,
          createdAt: userDev.createdAt || new Date(),
        },
      },
      { upsert: true, setDefaultsOnInsert: true }
    );

    upserted += 1;
  }

  console.log(`Synced ${upserted} developer record(s) into developers collection.`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
