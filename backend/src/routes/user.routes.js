const express = require('express');
const { body, param, query } = require('express-validator');
const userController = require('../controllers/user.controller');
const authController = require('../controllers/auth.controller');
const { validate } = require('../middlewares/validation');
const { protect, authorize } = require('../middlewares/auth');

const router = express.Router();

// Protect routes
router.use(protect);

// Get users by role (accessible to all authenticated users)
router.get('/', validate([
  query('role')
    .optional()
    .isIn(['student', 'guide', 'coordinator', 'admin'])
    .withMessage('Role must be either student, guide, coordinator, or admin'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 500 })
    .withMessage('Limit must be a number between 1 and 500'),
]), userController.getUsers);

// Search guides for autocomplete
router.get('/guides/search', userController.searchGuides);

// Search students for autocomplete
router.get('/students/search', userController.searchStudents);

// Search coordinators for autocomplete
router.get('/coordinators/search', userController.searchCoordinators);

// Search users by name - MUST be before /:id routes to prevent conflicts
router.get('/search', userController.searchUsers);

// Get all guides
router.get('/guides', userController.getGuides);

// Get all departments
router.get('/departments', userController.getAllDepartments);
router.post('/departments', userController.addDepartment);

// Get all students
router.get(
  '/students',
  validate([
    query('grouped')
      .optional()
      .isBoolean()
      .withMessage('Grouped parameter must be a boolean'),
  ]),
  userController.getStudents
);

// Get user by ID
router.get('/:id', userController.getUserById);

// Update user (coordinator or admin only)
router.put(
  '/:id',
  authorize('coordinator', 'admin'),
  validate([
    param('id').isMongoId().withMessage('Invalid user ID'),
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('email').optional().isEmail().withMessage('Please provide a valid email'),
    body('role')
      .optional()
      .isIn(['student', 'guide', 'coordinator', 'admin'])
      .withMessage('Role must be either student, guide, coordinator, or admin'),
    body('department').optional().trim(),
    body('specialization').optional().trim(),
    body('isActive').optional().isBoolean(),
  ]),
  userController.updateUser
);

// Delete user (coordinator or admin only)
router.delete(
  '/:id',
  authorize('coordinator', 'admin'),
  validate([param('id').isMongoId().withMessage('Invalid user ID')]),
  userController.deleteUser
);

// Add the new routes for guide specializations
router.get('/guides/specializations', protect, userController.getGuideSpecializations);
router.put('/:id/specialization', protect, authorize('admin', 'coordinator'), userController.updateGuideSpecialization);
router.put('/guides/bulk-update-specializations', protect, authorize('admin', 'coordinator'), userController.bulkUpdateGuideSpecializations);
router.put('/guides/fix-specializations', protect, authorize('admin', 'coordinator'), userController.fixGuideSpecializations);

// Public routes - these should not use the router.use(protect) middleware from above
router.use(function(req, res, next) {
  // Remove the protect middleware for the auth routes
  req.isAuthRoute = true;
  next();
});

// Auth routes should be handled by auth controller, not user controller
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authController.logout || ((req, res) => res.status(501).json({ message: 'Logout not implemented' })));
router.get('/refresh', authController.refreshToken || ((req, res) => res.status(501).json({ message: 'Token refresh not implemented' })));
router.get('/me', protect, authController.getMe);
router.put('/me', protect, authController.updateMe);
router.post('/forgot-password', authController.forgotPassword || ((req, res) => res.status(501).json({ message: 'Password reset not implemented' })));
router.post('/reset-password/:resetToken', authController.resetPassword || ((req, res) => res.status(501).json({ message: 'Password reset not implemented' })));

module.exports = router; 