const express = require('express');
const { getProjects, getProjectById } = require('../controllers/projectController');

const router = express.Router();

router.get('/projects', getProjects);
router.get('/project/:id', getProjectById);

// compatibility route if existing frontend uses /api/projects/:id
router.get('/projects/:id', getProjectById);

module.exports = router;