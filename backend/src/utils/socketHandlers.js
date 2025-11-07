const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Notification = require('../models/Notification');

/**
 * Socket.io event handlers
 * @param {Object} io - Socket.io server instance
 * @param {Object} socket - Socket connection instance
 */
module.exports = (io, socket) => {
  // Authenticate socket connection using JWT token
  socket.on('authenticate', async ({ token }) => {
    if (!token) {
      return socket.emit('error', { message: 'Authentication required' });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Get user
      const user = await User.findById(decoded.id);
      if (!user) {
        return socket.emit('error', { message: 'User not found' });
      }
      
      // Save user ID and join personal room
      socket.userId = user._id;
      socket.join(`user_${user._id}`);
      
      // Update user's online status
      user.isOnline = true;
      user.lastActive = Date.now();
      await user.save();
      
      // Emit to all sockets that user is online
      io.emit('user_status_change', {
        userId: user._id,
        isOnline: true
      });
      
      socket.emit('authenticated', { success: true });
      console.log(`User ${user._id} authenticated on socket ${socket.id}`);
      
      // Join rooms for groups user belongs to (handled by client)
      socket.on('join_group_room', ({ groupId }) => {
        socket.join(`group_${groupId}`);
        console.log(`User ${socket.userId} joined group_${groupId}`);
      });
    } catch (error) {
      console.error('Socket authentication error:', error);
      socket.emit('error', { message: 'Authentication failed' });
    }
  });
  
  // Handle direct message
  socket.on('send_direct_message', async (messageData) => {
    if (!socket.userId) {
      return socket.emit('error', { message: 'Authentication required' });
    }
    
    try {
      const { receiverId, content, attachments } = messageData;
      
      // Create message in database
      const message = await Message.create({
        sender: socket.userId,
        receiver: receiverId,
        content,
        attachments: attachments || [],
        messageType: 'direct'
      });
      
      // Populate message
      const populatedMessage = await Message.findById(message._id)
        .populate('sender', 'name email profilePicture')
        .populate('receiver', 'name email profilePicture');
      
      // Create notification
      await Notification.create({
        recipient: receiverId,
        sender: socket.userId,
        type: 'message_received',
        title: 'New Message',
        message: `You received a new message`,
        link: `/messages/direct/${socket.userId}`
      });
      
      // Emit to receiver's personal room
      io.to(`user_${receiverId}`).emit('receive_direct_message', populatedMessage);
      
      // Send acknowledgment back to sender
      socket.emit('message_sent', { messageId: message._id, success: true });
    } catch (error) {
      console.error('Error sending direct message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });
  
  // Handle group message
  socket.on('send_group_message', async (messageData) => {
    if (!socket.userId) {
      return socket.emit('error', { message: 'Authentication required' });
    }
    
    try {
      const { groupId, content, attachments } = messageData;
      
      // Create message in database
      const message = await Message.create({
        sender: socket.userId,
        group: groupId,
        content,
        attachments: attachments || [],
        messageType: 'group',
        readBy: [{ user: socket.userId, readAt: new Date() }]
      });
      
      // Populate message
      const populatedMessage = await Message.findById(message._id)
        .populate('sender', 'name email profilePicture')
        .populate('group', 'name');
      
      // Emit to group room
      io.to(`group_${groupId}`).emit('receive_group_message', populatedMessage);
      
      // Send acknowledgment back to sender
      socket.emit('message_sent', { messageId: message._id, success: true });
    } catch (error) {
      console.error('Error sending group message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });
  
  // Handle message read status
  socket.on('mark_messages_read', async ({ messageIds, isGroup }) => {
    if (!socket.userId) {
      return socket.emit('error', { message: 'Authentication required' });
    }
    
    try {
      for (const messageId of messageIds) {
        const message = await Message.findById(messageId);
        
        if (!message) continue;
        
        if (isGroup) {
          // For group messages, add user to readBy if not already there
          if (!message.readBy.some(read => read.user.toString() === socket.userId.toString())) {
            message.readBy.push({
              user: socket.userId,
              readAt: new Date()
            });
            await message.save();
          }
        } else {
          // For direct messages
          if (message.receiver.toString() === socket.userId.toString() && !message.isRead) {
            message.isRead = true;
            message.readAt = new Date();
            await message.save();
            
            // Notify sender that message is read
            io.to(`user_${message.sender}`).emit('message_read', {
              messageId,
              readAt: new Date()
            });
          }
        }
      }
      
      socket.emit('messages_marked_read', { success: true });
    } catch (error) {
      console.error('Error marking messages as read:', error);
      socket.emit('error', { message: 'Failed to mark messages as read' });
    }
  });
  
  // Handle typing indicator
  socket.on('typing', ({ to, isTyping, isGroup }) => {
    if (!socket.userId) return;
    
    if (isGroup) {
      // Emit to group room excluding the sender
      socket.to(`group_${to}`).emit('user_typing', {
        userId: socket.userId,
        isTyping,
        isGroup: true,
        groupId: to
      });
    } else {
      // Emit to direct message recipient
      io.to(`user_${to}`).emit('user_typing', {
        userId: socket.userId,
        isTyping,
        isGroup: false
      });
    }
  });
  
  // Handle user disconnect
  socket.on('disconnect', async () => {
    if (socket.userId) {
      try {
        // Update user's online status
        const user = await User.findById(socket.userId);
        if (user) {
          user.isOnline = false;
          user.lastActive = Date.now();
          await user.save();
          
          // Emit to all sockets that user is offline
          io.emit('user_status_change', {
            userId: user._id,
            isOnline: false,
            lastActive: user.lastActive
          });
        }
      } catch (error) {
        console.error('Error updating user status on disconnect:', error);
      }
    }
  });
}; 