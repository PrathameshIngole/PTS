const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    // Alias for sender to maintain backward compatibility
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    type: {
      type: String,
      required: true,
      enum: [
        'new_comment', 
        'forum_comment',
        'post_mention', 
        'comment_mention', 
        'announcement', 
        'project_invite',
        'task_assigned',
        'submission_feedback',
        'meeting_scheduled'
      ]
    },
    message: {
      type: String,
      required: true
    },
    // Link field (alias for url)
    link: {
      type: String
    },
    relatedPost: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ForumPost'
    },
    relatedComment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ForumPost.comments'
    },
    relatedProject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project'
    },
    relatedSubmission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission'
    },
    relatedMeeting: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Meeting'
    },
    isRead: {
      type: Boolean,
      default: false
    },
    url: {
      type: String
    }
  },
  {
    timestamps: true
  }
);

// Create indexes for quick lookups
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1 });

// Pre-save middleware to sync user and sender, and link and url
notificationSchema.pre('save', function(next) {
  // If sender is set but user isn't, copy sender to user
  if (this.sender && !this.user) {
    this.user = this.sender;
  }
  // If user is set but sender isn't, copy user to sender
  else if (this.user && !this.sender) {
    this.sender = this.user;
  }
  
  // If url is set but link isn't, copy url to link
  if (this.url && !this.link) {
    this.link = this.url;
  }
  // If link is set but url isn't, copy link to url
  else if (this.link && !this.url) {
    this.url = this.link;
  }
  
  next();
});

const Notification = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);

module.exports = Notification; 