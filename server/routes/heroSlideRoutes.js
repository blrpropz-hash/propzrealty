const express = require('express');
const { getPublicHeroSlides } = require('../controllers/homeHeroSlideController');

const router = express.Router();

router.get('/hero-slides', getPublicHeroSlides);

module.exports = router;
