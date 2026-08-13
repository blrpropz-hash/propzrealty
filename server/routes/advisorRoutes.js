const express = require('express');
const { verifyToken } = require('../middleware/authMiddleware');
const { projectChat } = require('../controllers/advisorController');
const { aiLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/project-chat', aiLimiter, verifyToken, projectChat);

module.exports = router;
