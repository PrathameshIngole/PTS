const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/auth.controller');
const { validate } = require('../middlewares/validation');
const { protect, authorize } = require('../middlewares/auth');

const router = express.Router();

// Register a new user
router.post(
  '/register',
  validate([
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    body('role')
      .optional()
      .isIn(['student', 'guide', 'coordinator', 'admin'])
      .withMessage('Role must be either student, guide, coordinator, or admin'),
  ]),
  authController.register
);

// Login user
router.post(
  '/login',
  validate([
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').notEmpty().withMessage('Password is required'),
  ]),
  authController.login
);

// Register coordinator (admin only)
router.post(
  '/register-coordinator',
  protect,
  validate([
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    body('department').notEmpty().withMessage('Department is required'),
  ]),
  authController.registerCoordinator
);

// Get current user
router.get('/me', protect, authController.getMe);

// Update current user
router.put(
  '/me',
  protect,
  validate([
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('department').optional().trim(),
    body('specialization').optional().trim(),
    body('bio').optional().trim(),
    body('phone').optional().trim(),
    body('notificationPreferences').optional().isObject(),
  ]),
  authController.updateMe
);

// Change password
router.put(
  '/change-password',
  protect,
  validate([
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters long'),
  ]),
  authController.changePassword
);

module.exports = router; 