const express = require('express');
const { body, param, query } = require('express-validator');
const forumController = require('../controllers/forum.controller');
const { validate } = require('../middlewares/validation');
const { protect } = require('../middlewares/auth');
const { uploadFile } = require('../middlewares/upload');
const mongoose = require('mongoose');

const router = express.Router();

// Protect all routes
router.use(protect);

// Get all forum posts
router.get('/', forumController.getPosts);

// Get forum categories
router.get('/categories', forumController.getCategories);

// Get popular tags
router.get('/tags', forumController.getTags);

// Create forum post
router.post(
  '/',
  uploadFile('attachments', 'multiple'),
  validate([
    body('title').trim().notEmpty().withMessage('Post title is required'),
    body('content').trim().notEmpty().withMessage('Post content is required'),
    body('isAnnouncement')
      .optional()
      .isBoolean()
      .withMessage('isAnnouncement must be a boolean'),
    body('attachments').optional().isArray()
  ]),
  forumController.createPost
);

// Get forum post by ID or handle create route
router.get(
  '/:id',
  validate([
    param('id').custom(value => {
      // Skip validation for 'create' since this is a special route
      if (value === 'create') return true;
      // Otherwise validate as MongoDB ID
      if (!mongoose.Types.ObjectId.isValid(value)) {
        throw new Error('Invalid post ID');
      }
      return true;
    })
  ]),
  forumController.getPost
);

// Update forum post
router.put(
  '/:id',
  uploadFile('attachments', 'multiple'),
  validate([
    param('id').isMongoId().withMessage('Invalid post ID'),
    body('title').optional().trim().notEmpty().withMessage('Post title is required'),
    body('content').optional().trim().notEmpty().withMessage('Post content is required'),
    body('isAnnouncement')
      .optional()
      .isBoolean()
      .withMessage('isAnnouncement must be a boolean'),
    body('attachments').optional().isArray()
  ]),
  forumController.updatePost
);

// Delete forum post
router.delete(
  '/:id',
  validate([param('id').isMongoId().withMessage('Invalid post ID')]),
  forumController.deletePost
);

// Add comment to forum post
router.post(
  '/:id/comments',
  validate([
    param('id').isMongoId().withMessage('Invalid post ID'),
    body('content').trim().notEmpty().withMessage('Comment content is required'),
    body('parentComment').optional().isMongoId().withMessage('Invalid parent comment ID')
  ]),
  forumController.addComment
);

// Delete comment from forum post
router.delete(
  '/:id/comments/:commentId',
  validate([
    param('id').isMongoId().withMessage('Invalid post ID'),
    param('commentId').isMongoId().withMessage('Invalid comment ID')
  ]),
  forumController.deleteComment
);

// Vote on a post
router.post(
  '/:id/vote',
  validate([
    param('id').isMongoId().withMessage('Invalid post ID'),
    body('voteType')
      .isIn(['upvote', 'downvote'])
      .withMessage('Vote type must be upvote or downvote')
  ]),
  forumController.votePost
);

module.exports = router; 