const express = require('express');
const { getPublicBlogPosts, getPublicBlogPostBySlug } = require('../controllers/blogController');

const router = express.Router();

router.get('/blogs', getPublicBlogPosts);
router.get('/blogs/:slug', getPublicBlogPostBySlug);

module.exports = router;
