require('./config/loadEnv');

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const {
  assertSecureEnvironment,
  getAllowedOrigins,
  getListenPort,
  getTrustProxySetting,
  isProduction,
  validateRequiredEnvironment,
} = require('./config/env');

const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const projectRoutes = require('./routes/projectRoutes');
const leadRoutes = require('./routes/leadRoutes');
const publicLeadRoutes = require('./routes/publicLeadRoutes');
const otpRoutes = require('./routes/otpRoutes');
const siteVisitRoutes = require('./routes/siteVisitRoutes');
const trackCallRoutes = require('./routes/trackCallRoutes');
const visitorTrackRoutes = require('./routes/visitorTrackRoutes');
const ogRoutes = require('./routes/ogRoutes');
const sitemapRoutes = require('./routes/sitemapRoutes');
const developerRoutes = require('./routes/developerRoutes');
const extractRoutes = require('./routes/extractRoutes');
const advisorRoutes = require('./routes/advisorRoutes');
const expertMeetingRoutes = require('./routes/expertMeetingRoutes');
const metaEventsRoutes = require('./routes/metaEventsRoutes');
const seoListingRoutes = require('./routes/seoListingRoutes');
const blogRoutes = require('./routes/blogRoutes');
const heroSlideRoutes = require('./routes/heroSlideRoutes');
const { getSettings } = require('./controllers/settingsController');
const { getPublicPage } = require('./controllers/staticPageController');
const { getPublicCmsPage } = require('./controllers/cmsPageController');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { blockDetailedHealthInProduction } = require('./middleware/healthGuard');
const { serveUploadObject } = require('./controllers/uploadsStreamController');

const app = express();
const PORT = getListenPort();
const allowedOrigins = getAllowedOrigins();
const trustProxy = getTrustProxySetting();

if (trustProxy !== undefined) {
  app.set('trust proxy', trustProxy);
}

app.disable('x-powered-by');

// Use an explicit allowlist (CORS_ORIGIN) in production — required when credentials: true.
// Do not use origin: "*" with credentials; browsers will block it. Set CORS_ORIGIN to
// https://propzrealty.in,https://www.propzrealty.in (or your live frontend origins).
// Normalise origins: also auto-allow the API host itself (for health checks / direct calls).
const apiHost = (process.env.API_URL || '').replace(/\/+$/, '');
const normalizeOrigin = (value) => String(value || '').trim().replace(/\/+$/, '').toLowerCase();
const configuredOrigins = [...new Set([...allowedOrigins, ...(apiHost ? [apiHost] : [])])];
const effectiveOrigins = configuredOrigins.map(normalizeOrigin).filter(Boolean);

const extractHostname = (originValue) => {
  try {
    return new URL(originValue).hostname.toLowerCase();
  } catch {
    return '';
  }
};

const isAllowedOrigin = (originValue) => {
  const origin = normalizeOrigin(originValue);
  if (!origin) return false;
  if (effectiveOrigins.includes(origin)) return true;

  // Safety fallback for same apex domain variants (http/https, www/non-www, subdomain mixups).
  const host = extractHostname(origin);
  if (!host) return false;
  // Local Vite / preview while API runs with NODE_ENV=production from .env
  if (
    host === '127.0.0.1' ||
    host === 'localhost' ||
    host === 'blrprop.in' ||
    host === 'www.blrprop.in' ||
    host === 'api.blrprop.in' ||
    host === 'propzrealty.in' ||
    host === 'www.propzrealty.in' ||
    host === 'api.propzrealty.in'
  ) {
    return true;
  }
  return false;
};

const corsOptions = {
  origin(origin, callback) {
    // Same-server calls (cURL, server-side fetch) have no Origin header → always allow.
    if (!origin) {
      callback(null, true);
      return;
    }

    // Dev: allow any browser origin.
    if (!isProduction) {
      callback(null, true);
      return;
    }

    if (isAllowedOrigin(origin)) {
      callback(null, true);
      return;
    }

    // Cursor / VS Code Simple Browser — deny quietly (not a real client).
    if (/^vscode-file:|^vscode-webview:/i.test(origin)) {
      callback(null, false);
      return;
    }

    // Deny without throwing — cors Error becomes an unhandled server error.
    console.warn(`[CORS] Blocked origin: ${origin}. Allowed: ${effectiveOrigins.join(', ')}`);
    callback(null, false);
  },
  credentials: true,
};

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'", 'https://assets.calendly.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://assets.calendly.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", 'https:', 'https://calendly.com', 'https://*.calendly.com'],
        frameSrc: ["'self'", 'https://calendly.com', 'https://*.calendly.com'],
      },
    },
    crossOriginResourcePolicy: false,
  })
);

app.use(cors(corsOptions));
app.use(cookieParser());

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.get('/uploads/:objectKey', serveUploadObject);

app.get('/api/health', (_req, res) => {
  res.status(200).json({ message: 'Server is running' });
});

// Firebase Admin diagnostic — dev/staging only (blocked in production).
app.get('/api/health/firebase', blockDetailedHealthInProduction, (_req, res) => {
  const { getFirebaseAdmin } = require('./config/firebaseAdmin');
  const rawKey = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');
  const checks = {
    FIREBASE_PROJECT_ID: !!process.env.FIREBASE_PROJECT_ID,
    FIREBASE_CLIENT_EMAIL: !!process.env.FIREBASE_CLIENT_EMAIL,
    FIREBASE_PRIVATE_KEY: !!process.env.FIREBASE_PRIVATE_KEY,
    FIREBASE_PRIVATE_KEY_BASE64: !!process.env.FIREBASE_PRIVATE_KEY_BASE64,
    privateKeyStartsCorrectly: rawKey.trim().startsWith('-----BEGIN PRIVATE KEY-----'),
    privateKeyEndsCorrectly: rawKey.trim().endsWith('-----END PRIVATE KEY-----') || rawKey.trim().endsWith('-----END PRIVATE KEY-----\n'),
    privateKeyLength: rawKey.length,
  };

  try {
    getFirebaseAdmin();
    return res.status(200).json({ status: 'ok', checks });
  } catch (err) {
    console.error('[health/firebase]', err && err.message ? err.message : err);
    return res.status(500).json({ status: 'error', error: 'Firebase diagnostic check failed', checks });
  }
});

// Google Sheets diagnostic — dev/staging only (blocked in production).
app.get('/api/health/sheets', blockDetailedHealthInProduction, async (_req, res) => {
  const sheetsEmail = process.env.GOOGLE_SHEETS_CLIENT_EMAIL || process.env.FIREBASE_CLIENT_EMAIL || '';
  const siteVisitsId = process.env.GOOGLE_SHEETS_SITE_VISITS_SPREADSHEET_ID || '';
  const whypropzId = process.env.GOOGLE_SHEETS_WHYPROPZ_SPREADSHEET_ID || '';

  const checks = {
    emailSource: process.env.GOOGLE_SHEETS_CLIENT_EMAIL ? 'GOOGLE_SHEETS_CLIENT_EMAIL' : (process.env.FIREBASE_CLIENT_EMAIL ? 'FIREBASE_CLIENT_EMAIL (fallback)' : 'MISSING'),
    keySource: process.env.GOOGLE_SHEETS_PRIVATE_KEY ? 'GOOGLE_SHEETS_PRIVATE_KEY' : (process.env.FIREBASE_PRIVATE_KEY ? 'FIREBASE_PRIVATE_KEY (fallback)' : 'MISSING'),
    SITE_VISITS_ID: !!siteVisitsId && !siteVisitsId.includes('PASTE'),
    WHYPROPZ_ID: !!whypropzId && !whypropzId.includes('PASTE'),
    WHATSAPP_ID: !!(process.env.GOOGLE_SHEETS_WHATSAPP_SPREADSHEET_ID || '').trim() && !(process.env.GOOGLE_SHEETS_WHATSAPP_SPREADSHEET_ID || '').includes('PASTE'),
    USERS_ID: !!(process.env.GOOGLE_SHEETS_USERS_SPREADSHEET_ID || '').trim() && !(process.env.GOOGLE_SHEETS_USERS_SPREADSHEET_ID || '').includes('PASTE'),
    PROJECTS_ID: !!(process.env.GOOGLE_SHEETS_PROJECTS_SPREADSHEET_ID || '').trim() && !(process.env.GOOGLE_SHEETS_PROJECTS_SPREADSHEET_ID || '').includes('PASTE'),
  };

  try {
    const { google } = require('googleapis');
    const rawKey = (process.env.GOOGLE_SHEETS_PRIVATE_KEY || process.env.FIREBASE_PRIVATE_KEY || '').replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');
    const auth = new google.auth.JWT({ email: sheetsEmail, key: rawKey, scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
    await auth.authorize();
    return res.status(200).json({ status: 'ok', checks });
  } catch (err) {
    console.error('[health/sheets]', err && err.message ? err.message : err);
    return res.status(500).json({ status: 'error', error: 'Sheets diagnostic check failed', checks });
  }
});

app.get('/api/status', (req, res) => {
  if (isProduction) {
    const expectedKey = process.env.STATUS_SECRET_KEY;
    const providedKey = req.headers['x-status-key'];
    if (!expectedKey || providedKey !== expectedKey) {
      return res.status(404).json({ message: 'Not found' });
    }
  }

  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  return res.status(200).json({
    server: 'running',
    database: stateMap[mongoose.connection.readyState] || 'unknown',
    uptime: process.uptime(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/otp', otpRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/public/leads', publicLeadRoutes);
app.use('/api/meta', metaEventsRoutes);
app.use('/api', projectRoutes);
app.use('/api', seoListingRoutes);
app.use('/api', blogRoutes);
app.use('/api', heroSlideRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/site-visits', siteVisitRoutes);
app.use('/api', trackCallRoutes);
app.use('/api', visitorTrackRoutes);
app.use('/api', extractRoutes);
app.use('/api/advisor', advisorRoutes);
app.use('/api/developer', developerRoutes);
app.use('/api/expert-meetings', expertMeetingRoutes);
app.get('/api/settings', getSettings);
app.get('/api/pages/:key', getPublicPage);
app.get('/api/cms-pages/:slug', getPublicCmsPage);
app.use('/', sitemapRoutes);

// OG meta-tag endpoint — serves project Open Graph HTML to social media crawlers.
// No auth required; bot User-Agents are redirected here by the frontend .htaccess.
app.use('/og', ogRoutes);

app.use(notFound);
app.use(errorHandler);

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error('Unhandled promise rejection:', message);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err.message);
  process.exit(1);
});

const startServer = async () => {
  try {
    validateRequiredEnvironment();
    assertSecureEnvironment();
    await connectDB();
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT} (http://127.0.0.1:${PORT})`);
    });

    const shutdown = (signal) => {
      console.log(`${signal} received — shutting down gracefully`);
      server.close(() => {
        mongoose.connection.close(false).then(() => {
          console.log('MongoDB connection closed');
          process.exit(0);
        }).catch(() => process.exit(0));
      });
      setTimeout(() => process.exit(1), 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();