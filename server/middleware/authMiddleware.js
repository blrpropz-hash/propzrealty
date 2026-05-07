const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Developer = require('../models/Developer');
const { getJwtFromRequest } = require('../lib/authCookie');

const verifyToken = async (req, res, next) => {
  const token = getJwtFromRequest(req);

  if (!token) {
    return res.status(401).json({ message: 'Token is required', code: 'TOKEN_MISSING' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (jwtErr) {
    if (jwtErr.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Session expired. Please sign in again.',
        code: 'TOKEN_EXPIRED',
      });
    }
    return res.status(401).json({
      message: 'Invalid session. Please sign in again.',
      code: 'TOKEN_INVALID',
    });
  }

  try {
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({ message: 'Invalid token user', code: 'USER_NOT_FOUND' });
    }

    req.user = user;
    req.auth = decoded;
    next();
  } catch (error) {
    console.error('Auth middleware database error:', error);
    return res.status(500).json({ message: 'Authentication check failed' });
  }
};

const verifyTokenOptional = async (req, _res, next) => {
  const token = getJwtFromRequest(req);
  if (!token) return next();

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return next();
  }

  try {
    const user = await User.findById(decoded.id).select('-password');
    if (user) req.user = user;
    return next();
  } catch {
    return next();
  }
};

const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  if (!req.auth || req.auth.mfaVerified !== true) {
    return res.status(403).json({ message: 'MFA verification required', code: 'MFA_REQUIRED' });
  }

  next();
};

const verifyDeveloperToken = async (req, res, next) => {
  const token = getJwtFromRequest(req);

  if (!token) {
    return res.status(401).json({ message: 'Token is required', code: 'TOKEN_MISSING' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (jwtErr) {
    if (jwtErr.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Session expired. Please sign in again.',
        code: 'TOKEN_EXPIRED',
      });
    }
    return res.status(401).json({
      message: 'Invalid session. Please sign in again.',
      code: 'TOKEN_INVALID',
    });
  }

  if (decoded.role !== 'developer') {
    return res.status(403).json({ message: 'Developer access required' });
  }

  try {
    let developer = await Developer.findById(decoded.id).select('-password');
    if (!developer) {
      developer = await User.findOne({ _id: decoded.id, role: 'developer' }).select('-password');
    }
    if (!developer) {
      return res.status(401).json({ message: 'Invalid token developer', code: 'DEVELOPER_NOT_FOUND' });
    }
    req.developer = developer;
    next();
  } catch (error) {
    console.error('Developer auth middleware database error:', error);
    return res.status(500).json({ message: 'Authentication check failed' });
  }
};

module.exports = {
  verifyToken,
  verifyTokenOptional,
  isAdmin,
  verifyDeveloperToken,
};