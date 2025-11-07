const express = require('express');
const { protect, authorize } = require('../middlewares/auth');
const { validate } = require('../middlewares/validation');
const { body, param } = require('express-validator');
const {
  getMessages,
  sendMessage,
  markAsRead,
  getBroadcastGroups,
  broadcastMessage,
  getBroadcastHistory,
  reactToMessage,
  replyToMessage,
  deleteBroadcast,
  deleteMessage
} = require('../controllers/chat.controller');

const router = express.Router();

// Protect all routes
router.use(protect);

// Get messages for a group
// @route GET /api/chat/groups/:groupId/messages
router.get(
  '/groups/:groupId/messages',
  validate([
    param('groupId').isMongoId().withMessage('Invalid group ID')
  ]),
  getMessages
);

// Send a message
// @route POST /api/chat/groups/:groupId/messages
router.post(
  '/groups/:groupId/messages',
  validate([
    param('groupId').isMongoId().withMessage('Invalid group ID'),
    body('content').trim().notEmpty().withMessage('Message content is required')
  ]),
  sendMessage
);

// Mark messages as read
// @route PUT /api/chat/groups/:groupId/messages/read
router.put(
  '/groups/:groupId/messages/read',
  validate([
    param('groupId').isMongoId().withMessage('Invalid group ID'),
    body('messageIds').isArray().withMessage('Message IDs must be an array'),
    body('messageIds.*').isMongoId().withMessage('Invalid message ID')
  ]),
  markAsRead
);

// Get groups that a user can broadcast to
// @route GET /api/chat/broadcast-groups
router.get(
  '/broadcast-groups',
  authorize('guide', 'coordinator', 'admin'),
  getBroadcastGroups
);

// Broadcast a message to multiple groups
// @route POST /api/chat/broadcast
router.post(
  '/broadcast',
  authorize('guide', 'coordinator', 'admin'),
  validate([
    body('content').trim().notEmpty().withMessage('Message content is required'),
    body('groupIds').isArray().withMessage('Group IDs must be an array'),
    body('groupIds.*').isMongoId().withMessage('Invalid group ID')
  ]),
  broadcastMessage
);

// Get broadcast history
// @route GET /api/chat/broadcast-history
router.get(
  '/broadcast-history',
  authorize('guide', 'coordinator', 'admin'),
  getBroadcastHistory
);

// React to a message
// @route POST /api/chat/messages/:id/react
router.post(
  '/messages/:id/react',
  validate([
    param('id').isMongoId().withMessage('Invalid message ID'),
    body('reaction').isString().withMessage('Reaction type is required')
  ]),
  reactToMessage
);

// Reply to a message
// @route POST /api/chat/messages/:messageId/reply
router.post(
  '/messages/:messageId/reply',
  validate([
    param('messageId').isMongoId().withMessage('Invalid message ID'),
    body('content').trim().notEmpty().withMessage('Reply content is required')
  ]),
  replyToMessage
);

// Delete a regular message
// @route DELETE /api/chat/messages/:id
router.delete(
  '/messages/:id',
  validate([
    param('id').isMongoId().withMessage('Invalid message ID')
  ]),
  deleteMessage
);

// Alternative delete message endpoint using POST
// @route POST /api/chat/messages/:id/delete
router.post(
  '/messages/:id/delete',
  validate([
    param('id').isMongoId().withMessage('Invalid message ID')
  ]),
  deleteMessage
);

// Delete a broadcast message
// @route DELETE /api/chat/broadcast/:id
router.delete(
  '/broadcast/:id',
  validate([
    param('id').isMongoId().withMessage('Invalid message ID')
  ]),
  deleteBroadcast
);

module.exports = router; 