const Notification = require('../models/notification.model');

/**
 * Creates a notification for a single recipient
 * @param {Object} data - Notification data
 * @param {string} data.recipientId - Recipient user ID
 * @param {string} data.senderId - Sender user ID (optional)
 * @param {string} data.type - Notification type
 * @param {string} data.message - Notification message
 * @param {string} data.relatedPost - Related forum post ID (optional)
 * @param {string} data.relatedComment - Related comment ID (optional)
 * @param {string} data.relatedProject - Related project ID (optional)
 * @param {string} data.relatedSubmission - Related submission ID (optional)
 * @param {string} data.relatedMeeting - Related meeting ID (optional)
 * @param {string} data.url - URL to navigate to (optional)
 * @returns {Promise<Object>} Created notification
 */
const createNotification = async (data) => {
  const notification = new Notification({
    recipient: data.recipientId,
    sender: data.senderId,
    type: data.type,
    message: data.message,
    relatedPost: data.relatedPost,
    relatedComment: data.relatedComment,
    relatedProject: data.relatedProject,
    relatedSubmission: data.relatedSubmission,
    relatedMeeting: data.relatedMeeting,
    url: data.url
  });

  return await notification.save();
};

/**
 * Creates notifications for multiple recipients
 * @param {Array} recipientIds - Array of recipient user IDs
 * @param {Object} notificationData - Notification data (excluding recipient)
 * @returns {Promise<Array>} Created notifications
 */
const createNotificationForMany = async (recipientIds, notificationData) => {
  const notifications = recipientIds.map(recipientId => ({
    recipient: recipientId,
    ...notificationData
  }));
  
  return await Notification.insertMany(notifications);
};

module.exports = {
  createNotification,
  createNotificationForMany
}; 