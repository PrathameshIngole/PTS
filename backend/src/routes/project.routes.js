const express = require('express');
const { body, param, query } = require('express-validator');
const projectController = require('../controllers/project.controller');
const { validate } = require('../middlewares/validation');
const { protect, authorize } = require('../middlewares/auth');

const router = express.Router();

// Protect all routes
router.use(protect);

// Get all projects
router.get(
  '/',
  validate([
    query('status')
      .optional()
      .isIn(['active', 'completed', 'archived'])
      .withMessage('Status must be either active, completed, or archived'),
  ]),
  projectController.getProjects
);

// Get project by ID
router.get(
  '/:id',
  validate([param('id').isMongoId().withMessage('Invalid project ID')]),
  projectController.getProjectById
);

// Create project
router.post(
  '/',
  protect,
  authorize('coordinator', 'guide'),
  validate([
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('endDate').notEmpty().withMessage('End date is required'),
  ]),
  projectController.createProject
);

// Update project
router.put(
  '/:id',
  protect,
  authorize('coordinator', 'guide'),
  validate([
    param('id').isMongoId().withMessage('Invalid project ID'),
    body('title').optional().trim().notEmpty().withMessage('Title is required'),
    body('description').optional().trim().notEmpty().withMessage('Description is required'),
    body('status').optional().isIn(['active', 'pending', 'completed', 'archived']).withMessage('Invalid status'),
  ]),
  projectController.updateProject
);

// Delete project
router.delete(
  '/:id',
  protect,
  authorize('coordinator', 'guide'),
  validate([
    param('id').isMongoId().withMessage('Invalid project ID'),
  ]),
  projectController.deleteProject
);

// Add milestone to project (coordinator or guide)
router.post(
  '/:id/milestones',
  authorize('coordinator', 'guide'),
  validate([
    param('id').isMongoId().withMessage('Invalid project ID'),
    body('title').trim().notEmpty().withMessage('Milestone title is required'),
    body('description').optional().trim(),
    body('dueDate').isISO8601().toDate().withMessage('Due date must be a valid date'),
  ]),
  projectController.addMilestone
);

// Update milestone (coordinator or guide)
router.put(
  '/:id/milestones/:milestoneId',
  authorize('coordinator', 'guide'),
  validate([
    param('id').isMongoId().withMessage('Invalid project ID'),
    param('milestoneId').isMongoId().withMessage('Invalid milestone ID'),
    body('title').optional().trim().notEmpty().withMessage('Milestone title cannot be empty'),
    body('description').optional().trim(),
    body('dueDate').optional().isISO8601().toDate().withMessage('Due date must be a valid date'),
  ]),
  projectController.updateMilestone
);

// Delete milestone (coordinator or guide)
router.delete(
  '/:id/milestones/:milestoneId',
  authorize('coordinator', 'guide'),
  validate([
    param('id').isMongoId().withMessage('Invalid project ID'),
    param('milestoneId').isMongoId().withMessage('Invalid milestone ID'),
  ]),
  projectController.deleteMilestone
);

module.exports = router; 