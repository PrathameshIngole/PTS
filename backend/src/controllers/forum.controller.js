const ForumPost = require('../models/forumPost.model');
const User = require('../models/User');
const Notification = require('../models/notification.model');
const { validateObjectId } = require('../utils/validation');
const { AppError } = require('../utils/errors');
const mongoose = require('mongoose');

/**
 * Get all forum posts
 * @route GET /api/forum
 * @access Private
 */
exports.getPosts = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      announcements,
      sort = '-createdAt'
    } = req.query;

    const query = {};
    
    // Apply filters
    if (announcements === 'true') query.isAnnouncement = true;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } }
      ];
    }

    const [posts, total] = await Promise.all([
      ForumPost.find(query)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(parseInt(limit))
        .populate('author', 'username profilePicture')
        .populate('lastActivity.user', 'username profilePicture')
        .populate('comments.author', 'username profilePicture'),
      ForumPost.countDocuments(query)
    ]);

    res.json({
      posts,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get forum categories
 * @route GET /api/forum/categories
 * @access Private
 */
exports.getCategories = async (req, res) => {
  try {
    // For now, return a static list of categories
    // In a real application, you might want to store these in a separate collection
    const categories = [
      { name: 'General', count: 0 },
      { name: 'Announcements', count: 0 },
      { name: 'Questions', count: 0 },
      { name: 'Suggestions', count: 0 },
      { name: 'Feedback', count: 0 }
    ];

    // Count posts in each category
    const counts = await Promise.all(
      categories.map(async (category) => {
        const count = await ForumPost.countDocuments({
          category: category.name
        });
        return { ...category, count };
      })
    );

    res.json({
      success: true,
      data: counts
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories'
    });
  }
};

/**
 * Get popular tags
 * @route GET /api/forum/tags
 * @access Private
 */
exports.getTags = async (req, res) => {
  try {
    // For now, return a static list of tags
    // In a real application, you might want to store these in a separate collection
    const tags = [
      { name: 'help', count: 0 },
      { name: 'bug', count: 0 },
      { name: 'feature', count: 0 },
      { name: 'question', count: 0 },
      { name: 'discussion', count: 0 }
    ];

    // Count posts with each tag
    const counts = await Promise.all(
      tags.map(async (tag) => {
        const count = await ForumPost.countDocuments({
          tags: tag.name
        });
        return { ...tag, count };
      })
    );

    res.json({
      success: true,
      data: counts
    });
  } catch (error) {
    console.error('Error fetching tags:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching tags'
    });
  }
};

/**
 * Get forum post by ID
 * @route GET /api/forum/:id
 * @access Private
 */
exports.getPost = async (req, res) => {
  try {
    const { id } = req.params;
    console.log('Fetching post with ID:', id);
    console.log('Request URL:', req.originalUrl);
    console.log('Request method:', req.method);
    console.log('User:', req.user ? req.user._id : 'No user');

    // Validate the id parameter
    if (!id || id === 'undefined' || id === 'null') {
      console.error('Invalid post ID detected in params:', id);
      console.error('Invalid ID request details:', {
        url: req.originalUrl,
        method: req.method,
        user: req.user ? req.user._id : 'No user',
        headers: req.headers,
        referer: req.headers.referer || 'No referer'
      });
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID'
      });
    }

    // Special handling for 'create' route
    if (id === 'create') {
      console.log('Handling create route - simplified template');
      // Return a simplified template without any complex structures
      return res.status(200).json({
        success: true,
        data: {
          _id: 'create',
          title: '',
          content: '',
          author: req.user._id,
          isAnnouncement: false,
          category: 'General'
        }
      });
    }

    // Check if ID is a valid MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.error('Invalid MongoDB ObjectId format:', id);
      console.error('Request source:', req.headers.referer || 'Unknown source');
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID'
      });
    }

    // Find post and populate author details
    const post = await ForumPost.findById(id)
      .populate('author', 'name email role profilePicture')
      .populate('comments.author', 'name email role profilePicture');

    if (!post) {
      console.log(`Post not found with ID: ${id}`);
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    console.log(`Successfully retrieved post: ${id}`);
    res.status(200).json({
      success: true,
      data: post
    });
  } catch (error) {
    console.error('Error in getPost:', error);
    console.error('Request details:', {
      url: req.originalUrl, 
      id: req.params.id,
      user: req.user ? req.user._id : 'No user'
    });
    res.status(500).json({
      success: false,
      message: 'Error fetching post: ' + error.message
    });
  }
};

/**
 * Create forum post
 * @route POST /api/forum
 * @access Private
 */
exports.createPost = async (req, res) => {
  try {
    console.log('Creating new post with minimal data');
    const { title, content, isAnnouncement, category, tags } = req.body;
    const userId = req.user._id;
    
    // Validate required fields - only title and content are truly required
    if (!title || !content) {
      return res.status(400).json({
        success: false,
        message: 'Title and content are required'
      });
    }
    
    // Check if user has permission to create announcements
    if (isAnnouncement && !['admin', 'coordinator'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only coordinators and administrators can create announcements'
      });
    }
    
    // Simple post creation - minimal fields only
    const newPost = new ForumPost({
      title: title,
      content: content,
      author: userId,
      isAnnouncement: isAnnouncement || false,
      category: category || 'General'
    });
    
    // Add tags if provided
    if (tags && Array.isArray(tags) && tags.length > 0) {
      newPost.tags = tags;
    }
    
    // Save the post without any complex structures
    await newPost.save();
    console.log('Post saved successfully with ID:', newPost._id);
    
    // Return success response with the created post
    res.status(201).json({
      success: true,
      data: {
        _id: newPost._id,
        title: newPost.title,
        content: newPost.content,
        author: newPost.author,
        isAnnouncement: newPost.isAnnouncement,
        category: newPost.category,
        createdAt: newPost.createdAt
      }
    });
  } catch (error) {
    console.error('Error creating post:', error);
    
    // Handle validation errors specifically
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation error: ' + Object.values(error.errors).map(err => err.message).join(', ')
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Error creating post: ' + error.message
    });
  }
};

/**
 * Update forum post
 * @route PUT /api/forum/:id
 * @access Private
 */
exports.updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, isAnnouncement, category, tags } = req.body;
    const userId = req.user._id;

    // Find post
    const post = await ForumPost.findById(id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Check if user is author or has admin/coordinator role
    const isAuthor = post.author.toString() === userId.toString();
    const isAdminOrCoordinator = ['admin', 'coordinator'].includes(req.user.role);
    
    if (!isAuthor && !isAdminOrCoordinator) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this post'
      });
    }

    // Update post fields
    if (title) post.title = title;
    if (content) post.content = content;
    
    // Only admin or coordinator can update announcement status
    if (isAnnouncement !== undefined && isAdminOrCoordinator) {
      post.isAnnouncement = isAnnouncement;
    }
    
    if (category) post.category = category;
    if (tags) post.tags = tags;
    
    // Handle file attachments
    if (req.files && req.files.length > 0) {
      const newAttachments = req.files.map(file => file.path);
      post.attachments = [...post.attachments, ...newAttachments];
    }
    
    // Update last activity
    post.lastActivity = [{
      user: userId,
      activityType: 'post_updated',
      timestamp: new Date()
    }];
    
    await post.save();
    
    // Populate author information
    const populatedPost = await ForumPost.findById(id)
      .populate({
        path: 'author',
        select: 'username profilePicture',
        model: User
      });
    
    res.json({
      success: true,
      data: populatedPost
    });
  } catch (error) {
    console.error('Error updating post:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating post'
    });
  }
};

/**
 * Delete forum post
 * @route DELETE /api/forum/:id
 * @access Private
 */
exports.deletePost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    // Find post
    const post = await ForumPost.findById(id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Check if user is author or has admin/coordinator role
    const isAuthor = post.author.toString() === userId.toString();
    const isAdminOrCoordinator = ['admin', 'coordinator'].includes(req.user.role);
    
    if (!isAuthor && !isAdminOrCoordinator) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this post'
      });
    }

    // Delete post
    await ForumPost.deleteOne({ _id: id });
    
    // Remove notifications related to this post
    await Notification.deleteMany({
      'relatedDocument.model': 'ForumPost',
      'relatedDocument.id': id
    });
    
    res.json({
      success: true,
      message: 'Post deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting post:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting post'
    });
  }
};

/**
 * Add comment to forum post
 * @route POST /api/forum/:id/comments
 * @access Private
 */
exports.addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.user._id;

    console.log(`Comment request received: on post ${id} by user ${userId}`);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid post ID' });
    }

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Comment content is required' });
    }

    // Find the post first
    const post = await ForumPost.findById(id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Create a new comment object
    const newComment = {
      content: content.trim(),
      author: userId,
      createdAt: new Date()
    };

    // Add the comment to the post using simple array push
    // Initialize comments array if it doesn't exist
    if (!post.comments) {
      post.comments = [];
    }
    
    post.comments.push(newComment);
    
    // Save the post with the new comment
    await post.save();
    
    // Get the comment we just added (last one in the array)
    const addedComment = post.comments[post.comments.length - 1];
    
    // Create notification for the post author if the commenter is not the author
    if (post.author.toString() !== userId.toString()) {
      try {
        await Notification.create({
          recipient: post.author,
          sender: userId,
          type: 'new_comment',
          message: `${req.user.name} commented on your post "${post.title}"`,
          link: `/newforum/${post._id}`,
          relatedPost: post._id,
          relatedComment: addedComment._id
        });
      } catch (notificationError) {
        // Just log the error but don't fail the comment creation
        console.error('Error creating notification:', notificationError);
      }
    }
    
    // Return success response with basic comment data
    res.json({
      success: true,
      data: {
        comment: {
          _id: addedComment._id,
          content: addedComment.content,
          author: {
            _id: req.user._id,
            name: req.user.name,
            role: req.user.role
          },
          createdAt: addedComment.createdAt
        },
        commentsCount: post.comments.length
      }
    });
  } catch (error) {
    console.error('Error adding comment:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation error: ' + Object.values(error.errors).map(err => err.message).join(', ')
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: 'Error adding comment: ' + error.message 
    });
  }
};

/**
 * Delete comment from forum post
 * @route DELETE /api/forum/:id/comments/:commentId
 * @access Private
 */
exports.deleteComment = async (req, res) => {
  try {
    const { id, commentId } = req.params;
    const userId = req.user._id;

    // Find post
    const post = await ForumPost.findById(id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Find comment
    const comment = post.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check if user is comment author or has admin/coordinator role
    const isCommentAuthor = comment.author.toString() === userId.toString();
    const isPostAuthor = post.author.toString() === userId.toString();
    const isAdminOrCoordinator = ['admin', 'coordinator'].includes(req.user.role);
    
    if (!isCommentAuthor && !isPostAuthor && !isAdminOrCoordinator) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this comment'
      });
    }

    // Remove comment and update last activity in one operation
    await ForumPost.findOneAndUpdate(
      { _id: id },
      {
        $pull: { comments: { _id: commentId } },
        $set: { 
          lastActivity: [{
            user: userId,
            activityType: 'comment_deleted',
            timestamp: new Date()
          }]
        }
      }
    );

    // Get updated post with populated fields
    const updatedPost = await ForumPost.findById(id)
      .populate({
        path: 'comments.author',
        select: 'name email role profilePicture',
        model: User
      })
      .populate({
        path: 'author',
        select: 'name email role profilePicture',
        model: User
      });
    
    res.json({
      success: true,
      data: {
        post: updatedPost,
        commentsCount: updatedPost.comments.length
      }
    });
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting comment'
    });
  }
};

/**
 * Vote on a post
 * @route POST /api/forum/:id/vote
 * @access Private
 */
exports.votePost = async (req, res) => {
  try {
    const { id } = req.params;
    const { voteType } = req.body;
    const userId = req.user._id;

    // Validate post ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID'
      });
    }

    // Find post
    const post = await ForumPost.findById(id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Initialize arrays if they don't exist
    if (!post.upvotes) post.upvotes = [];
    if (!post.downvotes) post.downvotes = [];

    // Check current vote status
    const hasUpvoted = post.upvotes.includes(userId);
    const hasDownvoted = post.downvotes.includes(userId);
    
    // Handle upvote
    if (voteType === 'upvote') {
      if (hasUpvoted) {
        // Remove upvote if already upvoted (toggle off)
        post.upvotes.pull(userId);
      } else {
        // Add upvote
        post.upvotes.push(userId);
        // Remove downvote if exists
        if (hasDownvoted) {
          post.downvotes.pull(userId);
        }
      }
    } 
    // Handle downvote
    else if (voteType === 'downvote') {
      if (hasDownvoted) {
        // Remove downvote if already downvoted (toggle off)
        post.downvotes.pull(userId);
      } else {
        // Add downvote
        post.downvotes.push(userId);
        // Remove upvote if exists
        if (hasUpvoted) {
          post.upvotes.pull(userId);
        }
      }
    }

    // Update last activity
    post.lastActivity = [{
      user: userId,
      activityType: voteType,
      timestamp: new Date()
    }];

    await post.save();

    // Return current vote counts and user's vote
    res.json({
      success: true,
      data: {
        upvotes: post.upvotes.length,
        downvotes: post.downvotes.length,
        userVote: post.upvotes.includes(userId) 
          ? 'upvote' 
          : post.downvotes.includes(userId)
            ? 'downvote'
            : null
      }
    });
  } catch (error) {
    console.error('Error processing vote:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing vote'
    });
  }
}; 