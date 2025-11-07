const express = require('express');
const { body, param, query } = require('express-validator');
const submissionController = require('../controllers/submission.controller');
const { validate } = require('../middlewares/validation');
const { protect, authorize } = require('../middlewares/auth');
const { uploadFile } = require('../middlewares/upload');

const router = express.Router();

// Protect all routes
router.use(protect);

// Get all submissions
router.get(
  '/',
  validate([
    query('project').optional().isMongoId().withMessage('Invalid project ID'),
    query('group').optional().isMongoId().withMessage('Invalid group ID'),
    query('milestone').optional().isMongoId().withMessage('Invalid milestone ID'),
    query('status')
      .optional()
      .isIn(['pending', 'approved', 'changes_requested', 'resubmitted', 'guide_pending', 'guide_approved', 'guide_rejected'])
      .withMessage('Status must be valid'),
    query('requireGuideVerification')
      .optional()
      .isBoolean()
      .withMessage('requireGuideVerification must be a boolean'),
  ]),
  submissionController.getSubmissions
);

// Get submissions requiring guide verification (guide only)
router.get(
  '/pending-verification',
  authorize('guide'),
  submissionController.getPendingVerificationSubmissions
);

// Get submission by ID
router.get(
  '/:id',
  validate([param('id').isMongoId().withMessage('Invalid submission ID')]),
  submissionController.getSubmission
);

// Create submission
router.post(
  '/',
  uploadFile('attachments', 'multiple'),
  validate([
    body('title').trim().notEmpty().withMessage('Submission title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('project').isMongoId().withMessage('Valid project ID is required'),
    body('group').isMongoId().withMessage('Valid group ID is required'),
    body('milestone').optional().isMongoId().withMessage('Valid milestone ID is required'),
    body('requireGuideVerification').optional().isBoolean(),
    body('attachments').optional().isArray(),
    body('deadline').optional().isISO8601().toDate().withMessage('Valid deadline date is required'),
  ]),
  submissionController.createSubmission
);

// Update submission
router.put(
  '/:id',
  uploadFile('attachments', 'multiple'),
  validate([
    param('id').isMongoId().withMessage('Invalid submission ID'),
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
    body('requireGuideVerification').optional().isBoolean(),
    body('attachments').optional().isArray(),
  ]),
  submissionController.updateSubmission
);

// Delete submission
router.delete(
  '/:id',
  validate([param('id').isMongoId().withMessage('Invalid submission ID')]),
  submissionController.deleteSubmission
);

// Guide verification for submission
router.post(
  '/:id/verify',
  authorize('guide'),
  validate([
    param('id').isMongoId().withMessage('Invalid submission ID'),
    body('status')
      .isIn(['approved', 'rejected'])
      .withMessage('Status must be either approved or rejected'),
    body('feedback').trim().optional(),
  ]),
  submissionController.verifySubmission
);

// Add feedback to submission (guide and coordinator only)
router.post(
  '/:id/feedback',
  authorize('guide', 'coordinator'),
  validate([
    param('id').isMongoId().withMessage('Invalid submission ID'),
    body('feedback').trim().optional(),
    body('status')
      .optional()
      .isIn(['pending', 'approved', 'changes_requested', 'resubmitted'])
      .withMessage('Status must be valid'),
  ]),
  submissionController.submitFeedback
);

// Create revision for a submission
router.post(
  '/:id/revisions',
  uploadFile('attachments', 'multiple'),
  validate([
    param('id').isMongoId().withMessage('Invalid submission ID'),
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
    body('attachments').optional().isArray(),
  ]),
  submissionController.createRevision
);

// @route   POST /api/submissions/:id/response
// @desc    Submit student response to a submission
// @access  Private (Student)
router.post('/:id/response', protect, submissionController.submitResponse);

// Validate submission data (helper endpoint for debugging)
router.post(
  '/validate',
  submissionController.validateSubmission
);

// Fix incorrect submission submitters (admin utility)
router.post(
  '/fix-submitters',
  authorize('coordinator'),
  submissionController.fixSubmissionSubmitters
);

module.exports = router; 