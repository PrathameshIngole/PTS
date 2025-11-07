const express = require('express');
const { body } = require('express-validator');
const profileController = require('../controllers/profile.controller');
const { validate } = require('../middlewares/validation');
const { protect } = require('../middlewares/auth');

const router = express.Router();

// Protect all routes
router.use(protect);

// Get user profile
router.get('/', profileController.getProfile);

// Update user profile
router.put(
  '/',
  validate([
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('email').optional().isEmail().withMessage('Please provide a valid email'),
    body('department').optional().trim(),
    body('specialization').optional().trim(),
    body('bio').optional().trim(),
    body('phone').optional().trim(),
    body('notificationPreferences').optional().isObject(),
  ]),
  profileController.updateProfile
);

module.exports = router; 