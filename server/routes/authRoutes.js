const express = require('express');
const {
	register,
	login,
	logout,
	verifyAdminMfaLogin,
	getAdminMfaStatus,
	beginAdminMfaSetup,
	confirmAdminMfaSetup,
	disableAdminMfa,
	getMe,
	getShortlist,
	updateShortlist,
	getSavedSearches,
	updateSavedSearches,
	trackActivity,
	trackPublicActivity,
	trackHeartbeat,
} = require('../controllers/authController');
const { trackBrochureDownload } = require('../controllers/brochureDownloadController');
const { verifyToken, verifyTokenOptional, isAdmin } = require('../middleware/authMiddleware');
const {
	authLimiter,
	adminAuthLimiter,
	authAccountLimiter,
	adminMfaLimiter,
	activityLimiter,
	heartbeatLimiter,
} = require('../middleware/rateLimiters');

const router = express.Router();

/** Email-based login is admin-only; apply stricter adminAuthLimiter for those attempts. */
const selectLoginLimiter = (req, res, next) => {
  const email = String(req.body?.email || '').trim();
  const hasPhone = String(req.body?.phone || '').trim().length > 0;
  const hasUsername = String(req.body?.username || '').trim().length > 0;
  if (email && !hasPhone && !hasUsername) {
    return adminAuthLimiter(req, res, next);
  }
  return authLimiter(req, res, next);
};

router.post('/register', authLimiter, authAccountLimiter, register);
router.post('/login', selectLoginLimiter, authAccountLimiter, login);
router.post('/admin/mfa/verify-login', adminMfaLimiter, verifyAdminMfaLogin);
router.post('/logout', logout);
router.get('/admin/mfa/status', verifyToken, isAdmin, getAdminMfaStatus);
router.post('/admin/mfa/setup/start', verifyToken, isAdmin, beginAdminMfaSetup);
router.post('/admin/mfa/setup/confirm', verifyToken, isAdmin, adminMfaLimiter, confirmAdminMfaSetup);
router.post('/admin/mfa/disable', verifyToken, isAdmin, adminMfaLimiter, disableAdminMfa);
router.get('/me', verifyToken, getMe);
router.get('/shortlist', verifyToken, getShortlist);
router.put('/shortlist', verifyToken, updateShortlist);
router.get('/saved-searches', verifyToken, getSavedSearches);
router.put('/saved-searches', verifyToken, updateSavedSearches);
router.post('/brochure-downloads', verifyTokenOptional, activityLimiter, trackBrochureDownload);
router.post('/activity', verifyToken, activityLimiter, trackActivity);
router.post('/activity/public', activityLimiter, trackPublicActivity);
router.post('/heartbeat', verifyTokenOptional, heartbeatLimiter, trackHeartbeat);

module.exports = router;