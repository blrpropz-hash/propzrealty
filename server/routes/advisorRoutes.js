const express = require('express');
const { verifyToken } = require('../middleware/authMiddleware');
const { projectChat } = require('../controllers/advisorController');
const rateLimit = require('express-rate-limit');

const advisorChatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({ message: 'Too many assistant messages. Please try again shortly.' }),
});

const router = express.Router();

router.post('/project-chat', advisorChatLimiter, verifyToken, projectChat);

module.exports = router;
