const mongoose = require('mongoose');

const ForumPostSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Post title is required'],
      trim: true,
    },
    content: {
      type: String,
      required: [true, 'Post content is required'],
      trim: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author is required'],
    },
    category: {
      type: String,
      enum: ['general', 'technical', 'project', 'guidance', 'resource', 'announcement'],
      default: 'general',
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    status: {
      type: String,
      enum: ['open', 'solved', 'closed'],
      default: 'open',
    },
    views: {
      type: Number,
      default: 0,
    },
    isAnnouncement: {
      type: Boolean,
      default: false,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    attachments: [
      {
        name: String,
        path: String,
        uploadDate: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    comments: [
      {
        content: {
          type: String,
          required: true,
        },
        author: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
        isAnswer: {
          type: Boolean,
          default: false,
        },
        upvotes: [
          {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
          },
        ],
        attachments: [
          {
            name: String,
            path: String,
          },
        ],
      },
    ],
    upvotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    downvotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Index for text search
ForumPostSchema.index({ title: 'text', content: 'text', tags: 'text' });

// Method to add a comment
ForumPostSchema.methods.addComment = function (comment) {
  this.comments.push(comment);
  return this.save();
};

// Method to mark a comment as an answer
ForumPostSchema.methods.markAsAnswer = function (commentId) {
  const comment = this.comments.id(commentId);
  if (comment) {
    comment.isAnswer = true;
    this.status = 'solved';
    return this.save();
  }
  return this;
};

// Method to upvote a post
ForumPostSchema.methods.upvote = function (userId) {
  // Remove user from downvotes if present
  this.downvotes = this.downvotes.filter(
    (id) => id.toString() !== userId.toString()
  );

  // Add to upvotes if not already present
  if (!this.upvotes.includes(userId)) {
    this.upvotes.push(userId);
  } else {
    // If already upvoted, remove the upvote (toggle)
    this.upvotes = this.upvotes.filter(
      (id) => id.toString() !== userId.toString()
    );
  }

  return this.save();
};

// Method to downvote a post
ForumPostSchema.methods.downvote = function (userId) {
  // Remove user from upvotes if present
  this.upvotes = this.upvotes.filter(
    (id) => id.toString() !== userId.toString()
  );

  // Add to downvotes if not already present
  if (!this.downvotes.includes(userId)) {
    this.downvotes.push(userId);
  } else {
    // If already downvoted, remove the downvote (toggle)
    this.downvotes = this.downvotes.filter(
      (id) => id.toString() !== userId.toString()
    );
  }

  return this.save();
};

// Method to increment view count
ForumPostSchema.methods.incrementView = function() {
  this.views += 1;
  return this.save();
};

// Static method to get popular posts
ForumPostSchema.statics.getPopularPosts = function(limit = 5) {
  return this.find()
    .sort({ views: -1, upvotes: -1 })
    .limit(limit)
    .populate('author', 'name profilePicture');
};

// Static method to get recent posts
ForumPostSchema.statics.getRecentPosts = function(limit = 10) {
  return this.find()
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('author', 'name profilePicture');
};

// Static method to get posts by category
ForumPostSchema.statics.getPostsByCategory = function(category, limit = 20, skip = 0) {
  return this.find({ category })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('author', 'name profilePicture');
};

const ForumPost = mongoose.model('ForumPost', ForumPostSchema);

module.exports = ForumPost; 