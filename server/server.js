require('./config/loadEnv');

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');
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
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const PORT = getListenPort();
const allowedOrigins = getAllowedOrigins();
const trustProxy = getTrustProxySetting();

if (trustProxy !== undefined) {
  app.set('trust proxy', trustProxy);
}

app.disable('x-powered-by');

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      callback(null, true);
      return;
    }

    // Non-production: allow any browser origin (avoids CORS failures for [::1], odd ports, LAN IPs, etc.).
    if (!isProduction) {
      callback(null, true);
      return;
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error('Origin not allowed by CORS'));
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
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", 'https:'],
      },
    },
    crossOriginResourcePolicy: false,
  })
);

app.use(cors(corsOptions));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(
  '/uploads',
  express.static(uploadsDir, {
    index: false,
    maxAge: isProduction ? '1d' : 0,
    immutable: isProduction,
  })
);

app.get('/api/health', (_req, res) => {
  res.status(200).json({ message: 'Server is running' });
});

app.get('/api/status', (_req, res) => {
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
app.use('/api', projectRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/site-visits', siteVisitRoutes);
app.use('/api', trackCallRoutes);
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    validateRequiredEnvironment();
    assertSecureEnvironment();
    await connectDB();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT} (http://127.0.0.1:${PORT})`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();