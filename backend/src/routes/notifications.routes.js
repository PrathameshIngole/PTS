const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/auth.js');
const notificationController = require('../controllers/notification.controller');

// Get all notifications for current user
router.get('/', protect, notificationController.getNotifications);

// Get unread notifications count
router.get('/unread-count', protect, notificationController.getUnreadCount);

// Mark notification as read
router.put('/:id/read', protect, notificationController.markAsRead);

// Mark all notifications as read
router.put('/read-all', protect, notificationController.markAllAsRead);

// Delete notification
router.delete('/:id', protect, notificationController.deleteNotification);

module.exports = router; 