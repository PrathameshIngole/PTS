const express = require('express');
const { body, param, query } = require('express-validator');
const meetingController = require('../controllers/meeting.controller');
const { validate } = require('../middlewares/validation');
const { protect, authorize } = require('../middlewares/auth');
const { uploadFile } = require('../middlewares/upload');

const router = express.Router();

// Protect all routes
router.use(protect);

// Get all meetings
router.get(
  '/',
  validate([
    query('group').optional().isMongoId().withMessage('Invalid group ID'),
    query('status')
      .optional()
      .isIn(['scheduled', 'ongoing', 'completed', 'cancelled'])
      .withMessage('Status must be valid'),
    query('upcoming')
      .optional()
      .isBoolean()
      .withMessage('Upcoming must be a boolean'),
  ]),
  meetingController.getMeetings
);

// Get meeting by ID
router.get(
  '/:id',
  validate([param('id').isMongoId().withMessage('Invalid meeting ID')]),
  meetingController.getMeetingById
);

// Create meeting (guide and coordinator only)
router.post(
  '/',
  authorize('guide', 'coordinator'),
  validate([
    body('title').trim().notEmpty().withMessage('Meeting title is required'),
    body('description').optional().trim(),
    body('group').isMongoId().withMessage('Valid group ID is required'),
    body('scheduledTime')
      .isISO8601()
      .toDate()
      .withMessage('Scheduled time must be a valid date'),
    body('endTime')
      .optional()
      .isISO8601()
      .toDate()
      .withMessage('End time must be a valid date'),
    body('location')
      .optional()
      .isIn(['online', 'in_person', 'hybrid'])
      .withMessage('Location must be either online, in_person, or hybrid'),
    body('meetingLink')
      .optional()
      .isURL()
      .withMessage('Meeting link must be a valid URL'),
    body('meetingAddress').optional().trim(),
    body('agenda').optional().isArray(),
    body('agenda.*.title').optional().trim().notEmpty(),
    body('agenda.*.duration').optional().isInt({ min: 1 }),
    body('agenda.*.presenter').optional().isMongoId(),
    body('recurring').optional().isObject(),
    body('recurring.isRecurring').optional().isBoolean(),
    body('recurring.frequency')
      .optional()
      .isIn(['daily', 'weekly', 'biweekly', 'monthly'])
      .withMessage('Frequency must be valid'),
    body('recurring.endDate')
      .optional()
      .isISO8601()
      .toDate()
      .withMessage('End date must be a valid date'),
  ]),
  meetingController.createMeeting
);

// Update meeting
router.put(
  '/:id',
  uploadFile('attachments', 'multiple'),
  validate([
    param('id').isMongoId().withMessage('Invalid meeting ID'),
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('description').optional().trim(),
    body('scheduledTime')
      .optional()
      .isISO8601()
      .toDate()
      .withMessage('Scheduled time must be a valid date'),
    body('endTime')
      .optional()
      .isISO8601()
      .toDate()
      .withMessage('End time must be a valid date'),
    body('location')
      .optional()
      .isIn(['online', 'in_person', 'hybrid'])
      .withMessage('Location must be either online, in_person, or hybrid'),
    body('meetingLink')
      .optional()
      .isURL()
      .withMessage('Meeting link must be a valid URL'),
    body('meetingAddress').optional().trim(),
    body('agenda').optional().isArray(),
    body('notes').optional().trim(),
    body('status')
      .optional()
      .isIn(['scheduled', 'ongoing', 'completed', 'cancelled'])
      .withMessage('Status must be valid'),
    body('attachments').optional().isArray(),
    body('recurring').optional().isObject(),
  ]),
  meetingController.updateMeeting
);

// Delete meeting
router.delete(
  '/:id',
  validate([param('id').isMongoId().withMessage('Invalid meeting ID')]),
  meetingController.deleteMeeting
);

// Update attendee status
router.put(
  '/:id/attendees/:userId',
  validate([
    param('id').isMongoId().withMessage('Invalid meeting ID'),
    param('userId').isMongoId().withMessage('Invalid user ID'),
    body('status')
      .isIn(['pending', 'accepted', 'declined', 'tentative'])
      .withMessage('Status must be valid'),
  ]),
  meetingController.updateAttendeeStatus
);

// Add attendee to meeting
router.post(
  '/:id/attendees',
  validate([
    param('id').isMongoId().withMessage('Invalid meeting ID'),
    body('userId').isMongoId().withMessage('Valid user ID is required'),
  ]),
  meetingController.addAttendee
);

module.exports = router; 