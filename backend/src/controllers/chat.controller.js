const Message = require('../models/Message');
const Group = require('../models/Group');
const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');

/**
 * Get messages for a group
 * @route GET /api/chat/groups/:groupId/messages
 * @access Private
 */
const getMessages = asyncHandler(async (req, res) => {
  try {
    const { groupId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const parsedLimit = parseInt(limit);
    const userId = req.user.id;

    // Convert userId to string for consistent comparison
    const userIdStr = userId.toString();
    
    // Safely convert ObjectIds to strings for comparison
    const safeToString = (id) => id ? id.toString() : '';
    
    console.log(`Checking access for user ID ${userId} to group ${groupId}`);
    
    // Get the group with populated students field
    const group = await Group.findById(groupId).populate('students', '_id');

    if (!group) {
      console.log(`Group ${groupId} does not exist`);
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check user access with proper null handling
    const isMember = 
      (group.members && Array.isArray(group.members) && group.members.some(id => safeToString(id) === userIdStr)) || 
      (group.students && Array.isArray(group.students) && group.students.some(student => {
        const studentId = typeof student === 'object' ? student._id : student;
        return safeToString(studentId) === userIdStr;
      })) ||
      (group.guide && safeToString(group.guide) === userIdStr) || 
      req.user.role === 'coordinator' || 
      req.user.role === 'admin';

    if (!isMember) {
      console.log(`Access denied for user ${userId} to group ${groupId}`);
      
      // Log group details for debugging
      console.log('Group details:', {
        id: group._id,
        members: group.members?.map(m => typeof m === 'object' ? m._id : m),
        students: group.students?.map(s => typeof s === 'object' ? s._id : s),
        guide: group.guide
      });
      
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this group chat'
      });
    } else {
      console.log(`Access granted for user ${userId} to group ${groupId}`);
    }

    const messages = await Message.find({ group: groupId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * parsedLimit)
      .limit(parsedLimit)
      .populate('sender', 'name email profileImage')
      .populate({
        path: 'replyTo',
        select: 'content sender',
        populate: {
          path: 'sender',
          select: 'name profileImage'
        }
      })
      .sort({ createdAt: 1 }); // Sort in ascending order for display

    res.status(200).json({
      success: true,
      data: messages
    });
  } catch (error) {
    console.error('Error in getMessages:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error when fetching messages' 
    });
  }
});

/**
 * Send a message in a group
 * @route POST /api/chat/groups/:groupId/messages
 * @access Private
 */
const sendMessage = asyncHandler(async (req, res) => {
  try {
    const { groupId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    if (!content || content.trim() === '') {
      return res.status(400).json({ message: 'Message content is required' });
    }

    // Convert userId to string for consistent comparison
    const userIdStr = userId.toString();
    
    // Safely convert ObjectIds to strings for comparison
    const safeToString = (id) => id ? id.toString() : '';
    
    console.log(`Checking access for user ID ${userId} to group ${groupId}`);
    
    // Get the group with populated students field
    const group = await Group.findById(groupId).populate('students', '_id');

    if (!group) {
      console.log(`Group ${groupId} does not exist`);
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check user access with proper null handling
    const isMember = 
      (group.members && Array.isArray(group.members) && group.members.some(id => safeToString(id) === userIdStr)) || 
      (group.students && Array.isArray(group.students) && group.students.some(student => {
        const studentId = typeof student === 'object' ? student._id : student;
        return safeToString(studentId) === userIdStr;
      })) ||
      (group.guide && safeToString(group.guide) === userIdStr) || 
      req.user.role === 'coordinator' || 
      req.user.role === 'admin';

    if (!isMember) {
      console.log(`Access denied for user ${userId} to group ${groupId}`);
      
      // Log group details for debugging
      console.log('Group details:', {
        id: group._id,
        members: group.members?.map(m => typeof m === 'object' ? m._id : m),
        students: group.students?.map(s => typeof s === 'object' ? s._id : s),
        guide: group.guide
      });
      
      return res.status(403).json({
        message: 'You do not have access to this group chat'
      });
    } else {
      console.log(`Access granted for user ${userId} to group ${groupId}`);
    }

    const message = new Message({
      content,
      sender: userId,
      group: groupId,
      readBy: [userId]
    });

    await message.save();

    // Populate sender details for the response
    await message.populate('sender', 'name email profileImage');

    // Emit the message to all connected clients in the group
    const io = req.app.get('io');
    io.to(groupId).emit('new_message', message);

    res.status(201).json(message);
  } catch (error) {
    console.error('Error in sendMessage:', error);
    res.status(500).json({ message: 'Server error when sending message' });
  }
});

/**
 * Mark messages as read
 * @route PUT /api/chat/groups/:groupId/messages/read
 * @access Private
 */
const markAsRead = asyncHandler(async (req, res) => {
  try {
    const { groupId } = req.params;
    const { messageIds } = req.body;
    const userId = req.user.id;

    if (!messageIds || !Array.isArray(messageIds) || messageIds.length === 0) {
      return res.status(400).json({ message: 'Message IDs are required' });
    }

    // Ensure userId is valid ObjectId
    let userObjectId;
    try {
      userObjectId = new mongoose.Types.ObjectId(userId);
    } catch (e) {
      console.error(`Invalid user ID format: ${userId}`);
      userObjectId = userId; // Fallback to string ID if not a valid ObjectId
    }

    // Check if user is part of the group
    console.log(`Checking access for user ID ${userId} to group ${groupId}`);
    let accessQuery = {
      _id: groupId,
      $or: [
        { students: userObjectId },   // Check if user is in students array
        { members: userObjectId },    // Check if user is in members array
        { guide: userId },            // Guide access
        { coordinator: userId },      // Coordinator access
        { admin: userId }             // Admin access
      ]
    };

    console.log('Group access query:', JSON.stringify(accessQuery));
    const group = await Group.findOne(accessQuery);

    if (!group) {
      console.log(`Access denied for user ${userId} to group ${groupId}`);
      
      // For debugging, check if group even exists
      const groupExists = await Group.findById(groupId);
      if (groupExists) {
        console.log(`Group exists, but user ${userId} doesn't have access. Group students:`, groupExists.students);
      } else {
        console.log(`Group ${groupId} does not exist`);
      }
      
      return res.status(403).json({
        message: 'You do not have access to this group chat'
      });
    } else {
      console.log(`Access granted for user ${userId} to group ${groupId}`);
    }

    await Message.updateMany(
      {
        _id: { $in: messageIds },
        group: groupId,
        readBy: { $ne: userId }
      },
      {
        $addToSet: { readBy: userId }
      }
    );

    // Emit event to notify others that messages were read
    const io = req.app.get('io');
    io.to(groupId).emit('messages_read', {
      userId,
      messageIds
    });

    res.status(200).json({
      message: 'Messages marked as read'
    });
  } catch (error) {
    console.error('Error in markAsRead:', error);
    res.status(500).json({ message: 'Server error when marking messages as read' });
  }
});

/**
 * Get groups that a user can broadcast to (for guides and coordinators)
 * @route GET /api/chat/broadcast-groups
 * @access Private - Only for guides and coordinators
 */
const getBroadcastGroups = asyncHandler(async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    if (!['guide', 'coordinator', 'admin'].includes(userRole)) {
      return res.status(403).json({
        message: 'Only guides and coordinators can access broadcast groups'
      });
    }

    let query = {};
    
    // For guides, only show groups they're assigned to
    if (userRole === 'guide') {
      query.guide = userId;
    }
    // For coordinators and admins, show all groups (no additional filters needed)

    const groups = await Group.find(query)
      .select('_id name project')
      .populate('project', 'title')
      .sort('name');

    res.status(200).json(groups);
  } catch (error) {
    console.error('Error in getBroadcastGroups:', error);
    res.status(500).json({ message: 'Server error when fetching broadcast groups' });
  }
});

/**
 * Broadcast a message to multiple groups
 * @route POST /api/chat/broadcast
 * @access Private - Only for guides and coordinators
 */
const broadcastMessage = asyncHandler(async (req, res) => {
  try {
    const { content, groupIds } = req.body;
    const userId = req.user.id;
    
    if (!content || content.trim() === '') {
      return res.status(400).json({ message: 'Message content is required' });
    }
    
    if (!groupIds || !Array.isArray(groupIds) || groupIds.length === 0) {
      return res.status(400).json({ message: 'At least one group must be selected for broadcasting' });
    }

    // Convert userId to string for consistent comparison
    const userIdStr = userId.toString();
    
    // Safely convert ObjectIds to strings for comparison
    const safeToString = (id) => id ? id.toString() : '';
    
    // Check if user is a guide, coordinator, or admin
    const isGuide = req.user.role === 'guide';
    const isCoordinator = req.user.role === 'coordinator';
    const isAdmin = req.user.role === 'admin';
    
    if (!isGuide && !isCoordinator && !isAdmin) {
      return res.status(403).json({ message: 'Only guides, coordinators, and admins can broadcast messages' });
    }
    
    const validGroupIds = [];
    const invalidGroupIds = [];
    
    // For each group, verify that the user has access to it
    for (const groupId of groupIds) {
      const group = await Group.findById(groupId).populate('students', '_id');
      
      if (!group) {
        invalidGroupIds.push(groupId);
        continue;
      }
      
      // For guides, check if they are assigned to the group
      if (isGuide) {
        const hasAccess = safeToString(group.guide) === userIdStr;
        if (!hasAccess) {
          invalidGroupIds.push(groupId);
          continue;
        }
      }
      
      // Coordinators and admins have access to all groups
      validGroupIds.push(groupId);
    }
    
    if (validGroupIds.length === 0) {
      return res.status(403).json({ 
        message: 'You do not have access to any of the selected groups',
        invalidGroups: invalidGroupIds
      });
    }
    
    // Create and save a message for each valid group
    const createdMessages = [];
    
    for (const groupId of validGroupIds) {
      const message = new Message({
        content,
        sender: userId,
        group: groupId,
        isBroadcast: true,
        readBy: [userId]
      });
      
      await message.save();
      
      // Populate the sender details
      await message.populate({
        path: 'sender',
        select: 'name email profileImage'
      });
      
      createdMessages.push(message);
      
      // Emit the message to all connected clients in the group
      const io = req.app.get('io');
      io.to(groupId.toString()).emit('new_message', message);
    }
    
    res.status(201).json({
      success: true,
      messages: createdMessages,
      validGroups: validGroupIds,
      invalidGroups: invalidGroupIds
    });
  } catch (error) {
    console.error('Error in broadcastMessage:', error);
    res.status(500).json({ message: 'Server error when broadcasting message' });
  }
});

/**
 * Get broadcast message history for user
 * @route GET /api/chat/broadcast-history
 * @access Private
 */
const getBroadcastHistory = asyncHandler(async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    let query = {};
    
    // Determine which groups the user can access based on their role
    if (userRole === 'guide') {
      // For guides, get groups they are guiding
      const guidedGroups = await Group.find({ guide: userId }).select('_id');
      const groupIds = guidedGroups.map(group => group._id);
      
      if (groupIds.length === 0) {
        return res.status(200).json({
          success: true,
          message: 'No broadcasts found',
          data: []
        });
      }
      
      query = { 
        group: { $in: groupIds },
        isBroadcast: true 
      };
    } else if (userRole === 'coordinator' || userRole === 'admin') {
      // Coordinators and admins can see all broadcast messages
      query = { isBroadcast: true };
    } else {
      // Regular users should not access broadcast history
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view broadcast history'
      });
    }
    
    // Get recent broadcasts, sorted by date
    const broadcasts = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('sender', 'name email profilePicture')
      .populate('group', 'name');
    
    res.status(200).json({
      success: true,
      message: 'Broadcast history retrieved successfully',
      data: broadcasts
    });
  } catch (error) {
    console.error('Error in getBroadcastHistory:', error);
    res.status(500).json({
      success: false,
      message: 'Server error when retrieving broadcast history'
    });
  }
});

/**
 * React to a message
 * @route POST /api/chat/messages/:id/react
 * @access Private
 */
const reactToMessage = asyncHandler(async (req, res) => {
  try {
    const messageId = req.params.id;
    const { reaction } = req.body;
    const userId = req.user.id;

    // Valid reactions list
    const validReactions = ['like', 'love', 'laugh', 'wow', 'sad', 'angry'];
    if (!validReactions.includes(reaction)) {
      return res.status(400).json({ message: 'Invalid reaction type' });
    }

    // Find the message
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Verify user has access to the group
    const group = await Group.findById(message.group);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Convert userId to string for consistent comparison
    const userIdStr = userId.toString();
    
    // Safely convert ObjectIds to strings for comparison
    const safeToString = (id) => id ? id.toString() : '';
    
    // Check user access with proper null handling
    const isMember = 
      (group.members && Array.isArray(group.members) && group.members.some(id => safeToString(id) === userIdStr)) || 
      (group.students && Array.isArray(group.students) && group.students.some(id => safeToString(id) === userIdStr)) ||
      (group.guide && safeToString(group.guide) === userIdStr) || 
      req.user.role === 'coordinator' || 
      req.user.role === 'admin';

    if (!isMember) {
      console.log(`User ${userId} not authorized for group ${group._id}. Roles: ${req.user.role}`);
      return res.status(403).json({ message: 'You are not authorized to access this group' });
    }

    // Check if user has already reacted with this reaction
    const existingReaction = message.reactions.find(
      r => safeToString(r.user) === userIdStr && r.type === reaction
    );

    if (existingReaction) {
      // Remove reaction if it already exists
      message.reactions = message.reactions.filter(
        r => !(safeToString(r.user) === userIdStr && r.type === reaction)
      );
    } else {
      // Remove any existing reactions of different types from this user
      message.reactions = message.reactions.filter(
        r => safeToString(r.user) !== userIdStr
      );
      // Add the new reaction
      message.reactions.push({ user: userId, type: reaction });
    }

    await message.save();

    // Notify connected clients about the reaction
    const io = req.app.get('io');
    io.to(message.group.toString()).emit('message_reaction', {
      messageId,
      reactions: message.reactions
    });

    res.status(200).json({ message: 'Reaction updated', reactions: message.reactions });
  } catch (error) {
    console.error('Error in reactToMessage:', error);
    res.status(500).json({ message: 'Server error when reacting to message' });
  }
});

/**
 * Reply to a message in a group chat
 * @route POST /api/chat/messages/:messageId/reply
 * @access Private
 */
const replyToMessage = asyncHandler(async (req, res) => {
  try {
    const messageId = req.params.messageId;
    const { content } = req.body;
    const userId = req.user.id;

    if (!content || content.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Reply content is required'
      });
    }

    // Find the original message being replied to
    const originalMessage = await Message.findById(messageId);
    if (!originalMessage) {
      return res.status(404).json({
        success: false,
        message: 'Original message not found'
      });
    }

    const groupId = originalMessage.group;

    // Convert userId to string for consistent comparison
    const userIdStr = userId.toString();
    
    // Safely convert ObjectIds to strings for comparison
    const safeToString = (id) => id ? id.toString() : '';
    
    // Get the group with populated students field
    const group = await Group.findById(groupId).populate('students', '_id');
    
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check user access with proper null handling
    const isMember = 
      (group.members && Array.isArray(group.members) && group.members.some(id => safeToString(id) === userIdStr)) || 
      (group.students && Array.isArray(group.students) && group.students.some(student => {
        const studentId = typeof student === 'object' ? student._id : student;
        return safeToString(studentId) === userIdStr;
      })) ||
      (group.guide && safeToString(group.guide) === userIdStr) || 
      req.user.role === 'coordinator' || 
      req.user.role === 'admin';

    if (!isMember) {
      console.log(`User ${userId} denied access to reply to message in group ${groupId}`);
      return res.status(403).json({
        success: false,
        message: 'You do not have access to reply to this message'
      });
    }

    // Create the reply message
    const replyMessage = new Message({
      content,
      sender: userId,
      group: groupId,
      replyTo: messageId,
      readBy: [userId]
    });

    await replyMessage.save();

    // Populate sender and replyTo details for the response
    await replyMessage.populate('sender', 'name email profileImage');
    await replyMessage.populate({
      path: 'replyTo',
      select: 'content sender',
      populate: {
        path: 'sender',
        select: 'name email profileImage'
      }
    });

    // Format the reply data for consistent structure in the frontend
    const formattedReply = {
      ...replyMessage.toObject(),
      replyTo: {
        _id: originalMessage._id,
        content: originalMessage.content,
        sender: {
          _id: originalMessage.sender._id || originalMessage.sender.id,
          name: originalMessage.sender.name,
          email: originalMessage.sender.email,
          profileImage: originalMessage.sender.profileImage
        }
      }
    };

    // Emit the reply to all connected clients in the group
    const io = req.app.get('io');
    io.to(groupId.toString()).emit('new_message', formattedReply);

    // Return the formatted reply in the response
    res.status(201).json({
      success: true,
      message: 'Reply sent successfully',
      data: formattedReply
    });
  } catch (error) {
    console.error('Error in replyToMessage:', error);
    res.status(500).json({
      success: false,
      message: 'Server error when replying to message'
    });
  }
});

/**
 * Delete a broadcast message
 * @route DELETE /api/chat/broadcast/:id
 * @access Private
 */
const deleteBroadcast = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Find the message
    const message = await Message.findById(id);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Broadcast message not found'
      });
    }
    
    // Verify the message is a broadcast
    if (!message.isBroadcast) {
      return res.status(400).json({
        success: false,
        message: 'Message is not a broadcast message'
      });
    }
    
    // Check if user is authorized to delete this broadcast
    const isAdmin = userRole === 'admin';
    const isMessageSender = message.sender.toString() === userId;
    const isGuide = userRole === 'guide';
    const isCoordinator = userRole === 'coordinator';
    
    if (!isMessageSender && !isAdmin) {
      if (isGuide || isCoordinator) {
        // Check if the user is the guide for this group
        const group = await Group.findById(message.group);
        if (!group) {
          return res.status(404).json({
            success: false,
            message: 'Group not found'
          });
        }
        
        const isGroupGuide = group.guide && group.guide.toString() === userId;
        const canAccessAsCoordinator = isCoordinator; // Coordinators can access all groups
        
        if (!isGroupGuide && !canAccessAsCoordinator) {
          return res.status(403).json({
            success: false,
            message: 'You are not authorized to delete this broadcast message'
          });
        }
      } else {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to delete this broadcast message'
        });
      }
    }
    
    // Delete the message
    await Message.findByIdAndDelete(id);
    
    // Notify clients about the deleted broadcast
    const io = req.app.get('io');
    io.to(message.group.toString()).emit('broadcastDeleted', { 
      messageId: id,
      groupId: message.group
    });
    
    res.status(200).json({
      success: true,
      message: 'Broadcast message deleted successfully'
    });
  } catch (error) {
    console.error('Error in deleteBroadcast:', error);
    res.status(500).json({
      success: false,
      message: 'Server error when deleting broadcast message'
    });
  }
});

/**
 * Delete a regular message
 * @route DELETE /api/chat/messages/:id
 * @access Private
 */
const deleteMessage = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Find the message
    const message = await Message.findById(id);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }
    
    // Check if user is authorized to delete this message
    const isAdmin = userRole === 'admin';
    const isMessageSender = message.sender.toString() === userId;
    const isGuide = userRole === 'guide';
    const isCoordinator = userRole === 'coordinator';
    
    if (!isMessageSender && !isAdmin) {
      if (isGuide || isCoordinator) {
        // Check if the user is the guide for this group
        const group = await Group.findById(message.group);
        if (!group) {
          return res.status(404).json({
            success: false,
            message: 'Group not found'
          });
        }
        
        const isGroupGuide = group.guide && group.guide.toString() === userId;
        const canAccessAsCoordinator = isCoordinator; // Coordinators can access all groups
        
        if (!isGroupGuide && !canAccessAsCoordinator) {
          return res.status(403).json({
            success: false,
            message: 'You are not authorized to delete this message'
          });
        }
      } else {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to delete this message'
        });
      }
    }
    
    // Delete the message
    await Message.findByIdAndDelete(id);
    
    // Notify clients about the deleted message
    const io = req.app.get('io');
    io.to(message.group.toString()).emit('message_deleted', { 
      messageId: id,
      groupId: message.group
    });
    
    res.status(200).json({
      success: true,
      message: 'Message deleted successfully'
    });
  } catch (error) {
    console.error('Error in deleteMessage:', error);
    res.status(500).json({
      success: false,
      message: 'Server error when deleting message'
    });
  }
});

module.exports = {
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
}; 