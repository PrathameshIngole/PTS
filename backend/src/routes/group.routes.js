const express = require('express');
const { body, param, query } = require('express-validator');
const groupController = require('../controllers/group.controller');
const { validate } = require('../middlewares/validation');
const { protect, authorize } = require('../middlewares/auth');

const router = express.Router();

// Protect all routes
router.use(protect);

// Get all groups
router.get(
  '/',
  validate([
    query('project').optional().isMongoId().withMessage('Invalid project ID'),
    query('guide').optional().isMongoId().withMessage('Invalid guide ID'),
    query('status')
      .optional()
      .isIn(['forming', 'active', 'completed'])
      .withMessage('Status must be either forming, active, or completed'),
  ]),
  groupController.getGroups
);

// Get group by ID
router.get(
  '/:id',
  validate([param('id').isMongoId().withMessage('Invalid group ID')]),
  groupController.getGroupById
);

// Create group
router.post(
  '/',
  validate([
    body('name').trim().notEmpty().withMessage('Group name is required'),
    body('project').isMongoId().withMessage('Valid project ID is required'),
    body('guide').isMongoId().withMessage('Valid guide ID is required'),
    body('students')
      .isArray({ min: 1 })
      .withMessage('At least one student is required'),
    body('students.*').isMongoId().withMessage('Valid student IDs are required'),
    body('description').optional().trim(),
    body('status')
      .optional()
      .isIn(['forming', 'active', 'completed'])
      .withMessage('Status must be either forming, active, or completed'),
  ]),
  groupController.createGroup
);

// Update group
router.put(
  '/:id',
  validate([
    param('id').isMongoId().withMessage('Invalid group ID'),
    body('name').optional().trim().notEmpty().withMessage('Group name cannot be empty'),
    body('guide').optional().isMongoId().withMessage('Valid guide ID is required'),
    body('description').optional().trim(),
    body('status')
      .optional()
      .isIn(['forming', 'active', 'completed'])
      .withMessage('Status must be either forming, active, or completed'),
  ]),
  groupController.updateGroup
);

// Delete group (coordinator only)
router.delete(
  '/:id',
  authorize('coordinator'),
  validate([param('id').isMongoId().withMessage('Invalid group ID')]),
  groupController.deleteGroup
);

// Add student to group
router.post(
  '/:id/students',
  validate([
    param('id').isMongoId().withMessage('Invalid group ID'),
    body('studentId').isMongoId().withMessage('Valid student ID is required'),
  ]),
  groupController.addStudent
);

// Remove student from group
router.delete(
  '/:id/students/:studentId',
  validate([
    param('id').isMongoId().withMessage('Invalid group ID'),
    param('studentId').isMongoId().withMessage('Invalid student ID'),
  ]),
  groupController.removeStudent
);

// Get group progress data
router.get(
  '/:id/progress',
  protect,
  validate([param('id').isMongoId().withMessage('Invalid group ID')]),
  groupController.getGroupProgress
);

// Remove guide from group (coordinator only)
router.delete(
  '/:id/guide',
  authorize('coordinator'),
  validate([param('id').isMongoId().withMessage('Invalid group ID')]),
  groupController.removeGuide
);

module.exports = router; 