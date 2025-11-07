const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: [
      'post_created',
      'post_updated',
      'comment_added',
      'comment_deleted',
      'upvote',
      'downvote',
      'meeting_scheduled',
      'meeting_updated',
      'meeting_cancelled',
      'submission_approved',
      'submission_rejected',
      'submission_changes_requested',
      'submission_resubmitted'
    ]
  },
  message: {
    type: String,
    required: true
  },
  link: {
    type: String,
    required: true
  },
  isRead: {
    type: Boolean,
    default: false
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true
});

// Static method to create a notification
notificationSchema.statics.createNotification = async function (
  notificationData
) {
  return this.create(notificationData);
};

// Static method to create notifications for multiple recipients
notificationSchema.statics.notifyMany = async function (recipients, notificationData) {
  const notifications = recipients.map((recipient) => ({
    ...notificationData,
    recipient,
  }));

  return this.insertMany(notifications);
};

// Method to mark notification as read
notificationSchema.methods.markAsRead = function () {
  this.isRead = true;
  return this.save();
};

// Static method to get unread notifications count
notificationSchema.statics.getUnreadCount = function(userId) {
  return this.countDocuments({
    user: userId,
    isRead: false
  });
};

// Static method to get unread notifications
notificationSchema.statics.getUnreadNotifications = function(userId, limit = 20) {
  return this.find({
    user: userId,
    isRead: false
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .populate('sender', 'name profilePicture');
};

// Static method to get all notifications for a user
notificationSchema.statics.getAllNotifications = function(userId, limit = 50, skip = 0) {
  return this.find({
    user: userId
  })
  .sort({ createdAt: -1 })
  .skip(skip)
  .limit(limit)
  .populate('sender', 'name profilePicture');
};

// Static method to mark all notifications as read
notificationSchema.statics.markAllAsRead = function(userId) {
  return this.updateMany(
    { user: userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
};

module.exports = mongoose.model('Notification', notificationSchema); 