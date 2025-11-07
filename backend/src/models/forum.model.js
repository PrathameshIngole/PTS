const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const lastActivitySchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  activityType: {
    type: String,
    enum: ['post_created', 'post_updated', 'comment_added', 'comment_deleted', 'vote', 'comment_updated'],
    required: true
  },
  data: {
    type: Schema.Types.Mixed
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const commentSchema = new Schema({
  content: {
    type: String,
    required: true,
    trim: true
  },
  author: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

const forumPostSchema = new Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  content: {
    type: String,
    required: true
  },
  author: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    required: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  comments: [commentSchema],
  upvotes: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  downvotes: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  isAnnouncement: {
    type: Boolean,
    default: false
  },
  attachments: [{
    filename: String,
    url: String,
    size: Number,
    type: String
  }],
  lastActivity: [lastActivitySchema],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Add indexes
forumPostSchema.index({ title: 'text', content: 'text' });
forumPostSchema.index({ category: 1 });
forumPostSchema.index({ tags: 1 });
forumPostSchema.index({ createdAt: -1 });
forumPostSchema.index({ 'comments.createdAt': -1 });

// Add a pre-save middleware to clean up invalid activity types
forumPostSchema.pre('save', function(next) {
  if (this.lastActivity && this.lastActivity.length > 0) {
    const validActivityTypes = ['post_created', 'post_updated', 'comment_added', 'comment_deleted', 'vote', 'comment_updated'];
    this.lastActivity = this.lastActivity.filter(activity => 
      validActivityTypes.includes(activity.activityType)
    );
  }
  next();
});

// Add a static method to clean up existing data
forumPostSchema.statics.cleanupInvalidActivityTypes = async function() {
  const validActivityTypes = ['post_created', 'post_updated', 'comment_added', 'comment_deleted', 'vote', 'comment_updated'];
  
  await this.updateMany(
    { 'lastActivity.activityType': { $nin: validActivityTypes } },
    { $pull: { lastActivity: { activityType: { $nin: validActivityTypes } } } }
  );
};

const ForumPost = mongoose.model('ForumPost', forumPostSchema);

// Run the cleanup on startup
ForumPost.cleanupInvalidActivityTypes().catch(console.error);

module.exports = ForumPost; 