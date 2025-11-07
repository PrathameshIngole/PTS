const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const {
  getCoordinatorReports,
  getGuideReports,
  getGroupReport
} = require('../controllers/report.controller');

// Get all reports (coordinator only)
router.get('/coordinator', protect, getCoordinatorReports);

// Get guide's group reports
router.get('/guide', protect, getGuideReports);

// Get detailed report for a specific group
router.get('/group/:groupId', protect, getGroupReport);

module.exports = router; 