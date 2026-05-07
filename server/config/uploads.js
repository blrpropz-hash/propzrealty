const fs = require('fs');
const path = require('path');

const resolveUploadsDir = () => {
  const configured = String(process.env.UPLOADS_DIR || '').trim();
  // If absolute path is provided, use it directly.
  if (configured && path.isAbsolute(configured)) {
    return configured;
  }
  // Relative paths are resolved from server root.
  if (configured) {
    return path.resolve(__dirname, '..', configured);
  }
  // Backward-compatible default.
  return path.join(__dirname, '..', 'uploads');
};

const getUploadsDir = () => resolveUploadsDir();

const ensureUploadsDir = () => {
  const dir = resolveUploadsDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
};

module.exports = {
  getUploadsDir,
  ensureUploadsDir,
};
