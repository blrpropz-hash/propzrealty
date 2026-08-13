const express = require('express');
const {
  getPublicSeoListings,
  getPublicSeoListingBySlug,
} = require('../controllers/seoListingController');

const router = express.Router();

router.get('/seo-listings', getPublicSeoListings);
router.get('/seo-listings/:slug', getPublicSeoListingBySlug);

module.exports = router;
