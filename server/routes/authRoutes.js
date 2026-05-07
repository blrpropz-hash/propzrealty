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
const { verifyToken, verifyTokenOptional, isAdmin } = require('../middleware/authMiddleware');
const {
	authLimiter,
	adminAuthLimiter,
	adminMfaLimiter,
	activityLimiter,
	heartbeatLimiter,
} = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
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
router.post('/activity', verifyToken, activityLimiter, trackActivity);
router.post('/activity/public', activityLimiter, trackPublicActivity);
router.post('/heartbeat', verifyTokenOptional, heartbeatLimiter, trackHeartbeat);

module.exports = router;