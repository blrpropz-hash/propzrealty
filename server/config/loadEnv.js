const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env');

if (fs.existsSync(envPath)) {
  // Production: .env wins over panel defaults (long keys like FIREBASE_PRIVATE_KEY).
  // Development: keep shell PORT=5002 etc. so local port overrides are not clobbered.
  const override = process.env.NODE_ENV === 'production';
  require('dotenv').config({ path: envPath, override });
}
