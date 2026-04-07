const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env');

if (fs.existsSync(envPath)) {
  // override: true ensures the .env file on the server always wins over
  // hosting-panel injected env vars (which can silently truncate long values
  // like FIREBASE_PRIVATE_KEY). Upload the correct .env to the server root
  // and it will be used as the single source of truth.
  require('dotenv').config({ path: envPath, override: true });
}
