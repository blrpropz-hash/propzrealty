const express = require('express');
const {
	register,
	login,
	getMe,
	getShortlist,
	updateShortlist,
	getSavedSearches,
	updateSavedSearches,
	trackActivity,
} = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');
const { authLimiter, activityLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/me', verifyToken, getMe);
router.get('/shortlist', verifyToken, getShortlist);
router.put('/shortlist', verifyToken, updateShortlist);
router.get('/saved-searches', verifyToken, getSavedSearches);
router.put('/saved-searches', verifyToken, updateSavedSearches);
router.post('/activity', verifyToken, activityLimiter, trackActivity);

module.exports = router;