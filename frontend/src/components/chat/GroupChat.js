import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  TextField,
  IconButton,
  Typography,
  Avatar,
  List,
  ListItem,
  ListItemText,
  Divider,
  CircularProgress,
  Card,
  CardContent,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button
} from '@mui/material';
import { Send as SendIcon, Reply as ReplyIcon, ThumbUp, Cancel as CancelIcon, Delete as DeleteIcon } from '@mui/icons-material';
import CampaignIcon from '@mui/icons-material/Campaign';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import io from 'socket.io-client';
import api from '../../services/api';

const GroupChat = ({ groupId }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState(null);
  const currentUser = useSelector(selectCurrentUser);
  const messagesEndRef = useRef(null);
  const socketRef = useRef();

  // Helper to normalize user ID (accounting for both _id and id properties)
  const getUserId = (user) => {
    if (!user) return null;
    return user.id || user._id;
  };

  // Connect to WebSocket when component mounts
  useEffect(() => {
    // Get auth token
    const token = localStorage.getItem('token');
    
    // Ensure we have a token and group ID before connecting
    if (!token || !groupId) {
      console.error('Missing token or groupId for socket connection');
      setLoading(false);
      setError('Missing authentication information. Please try logging in again.');
      return;
    }
    
    try {
      socketRef.current = io('http://localhost:5000', {
        query: { groupId },
        auth: { token }
      });
      
      // Listen for connection errors
      socketRef.current.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        setLoading(false);
        setError('Unable to connect to chat. Please try again later.');
      });

      // Load existing messages
      const loadMessages = async () => {
        try {
          console.log(`Loading messages for group ${groupId}`);
          const response = await api.get(`/api/chat/groups/${groupId}/messages`);
          console.log('Messages response:', response.data);
          
          // Extract messages from the response (handle different formats)
          let loadedMessages = [];
          if (Array.isArray(response.data)) {
            loadedMessages = response.data;
          } else if (response.data && Array.isArray(response.data.data)) {
            loadedMessages = response.data.data;
          } else if (response.data && response.data.success) {
            loadedMessages = response.data.data || [];
          } else {
            // Fallback to empty array if data format is unexpected
            console.error("Unexpected response format:", response.data);
            loadedMessages = [];
          }
          
          console.log('Raw loaded messages:', JSON.stringify(loadedMessages.slice(0, 3)));
          
          // Map through all messages to process replies
          const processedMessages = loadedMessages.map(msg => {
            // If this is a reply message, make sure it has a properly formatted replyTo object
            if (msg.replyTo) {
              console.log(`Processing reply message ${msg._id}, replyTo:`, JSON.stringify(msg.replyTo));
              
              // Get a reference to the original message that was replied to
              let originalMessageId;
              let originalMessage;
              
              // Handle different replyTo formats from the API
              if (typeof msg.replyTo === 'string') {
                // Format 1: replyTo is just a string ID
                originalMessageId = msg.replyTo;
              } else if (msg.replyTo._id) {
                // Format 2: replyTo is an object with at least an _id field
                originalMessageId = msg.replyTo._id;
              }
              
              // Try to find the original message in our loaded messages
              if (originalMessageId) {
                originalMessage = loadedMessages.find(m => m._id === originalMessageId);
              }
              
              if (originalMessage) {
                console.log(`Found original message for reply ${msg._id}:`, originalMessage.content.slice(0, 30));
                
                // Create a complete replyTo object
                return {
                  ...msg,
                  replyTo: {
                    _id: originalMessageId,
                    content: originalMessage.content,
                    sender: {
                      _id: originalMessage.sender._id || originalMessage.sender.id,
                      name: originalMessage.sender.name
                    }
                  }
                };
              } else {
                console.log(`Original message not found for reply ${msg._id}`);
                
                // If we can't find the original message, create a placeholder
                return {
                  ...msg,
                  replyTo: {
                    _id: originalMessageId || msg.replyTo._id || 'unknown',
                    content: msg.replyTo.content || 'Original message unavailable',
                    sender: {
                      _id: msg.replyTo.sender?._id || 'unknown',
                      name: msg.replyTo.sender?.name || 'User'
                    }
                  }
                };
              }
            }
            
            // If not a reply message, return as is
            return msg;
          });
          
          console.log(`Processed ${processedMessages.length} messages, ${processedMessages.filter(m => m.replyTo).length} replies`);
          setMessages(processedMessages);
        } catch (err) {
          console.error('Error loading messages:', err);
          setMessages([]);
          
          // Set appropriate error message
          if (err.response?.status === 403) {
            setError('You do not have permission to access this group chat.');
          } else {
            setError('Unable to load messages. Please try again later.');
          }
        } finally {
          setLoading(false);
        }
      };

      loadMessages();

      return () => {
        if (socketRef.current) {
          socketRef.current.disconnect();
        }
      };
    } catch (error) {
      console.error('Error setting up socket connection:', error);
      setLoading(false);
      setError('Chat connection failed. Please refresh the page and try again.');
    }
  }, [groupId]);

  // Helper to format reply messages for display - completely reworked for robustness
  const formatReplyMessage = (message, currentMessages) => {
    if (!message) return message;
    
    console.log('Formatting message with ID:', message._id);
    console.log('Message structure:', JSON.stringify(message, null, 2));
    
    // If not a reply message, just return as is
    if (!message.replyTo) {
      console.log('Not a reply message, returning as is');
      return message;
    }
    
    // Handle different possible formats for replyTo
    // Format 1: replyTo is just a string ID
    if (typeof message.replyTo === 'string') {
      console.log('Format 1: replyTo is a string ID:', message.replyTo);
      const replyToId = message.replyTo;
      const originalMessage = currentMessages.find(m => m._id === replyToId);
      
      if (originalMessage) {
        console.log('Found original message:', originalMessage.content);
        return {
          ...message,
          replyTo: {
            _id: originalMessage._id,
            content: originalMessage.content,
            sender: originalMessage.sender
          }
        };
      } else {
        console.log('Original message not found, using placeholder');
        return {
          ...message,
          replyTo: {
            _id: replyToId,
            content: 'Original message unavailable',
            sender: { name: 'User' }
          }
        };
      }
    }
    
    // Format 2: replyTo is an object with _id only
    if (typeof message.replyTo === 'object' && message.replyTo._id && !message.replyTo.content) {
      console.log('Format 2: replyTo is an object with _id only:', message.replyTo._id);
      const replyToId = message.replyTo._id;
      const originalMessage = currentMessages.find(m => m._id === replyToId);
      
      if (originalMessage) {
        console.log('Found original message:', originalMessage.content);
        return {
          ...message,
          replyTo: {
            _id: originalMessage._id,
            content: originalMessage.content,
            sender: originalMessage.sender
          }
        };
      } else {
        console.log('Original message not found, keeping minimal structure');
        return message;
      }
    }
    
    // Format 3: replyTo is a complete object with content and sender
    if (typeof message.replyTo === 'object' && message.replyTo.content) {
      console.log('Format 3: replyTo is a complete object with content');
      // Already properly formatted
      return message;
    }
    
    // Unknown format - just log and return as is
    console.log('Unknown replyTo format:', message.replyTo);
    return message;
  };

  // Set up socket event listeners
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;
    
    // Function to handle new messages
    const handleNewMessage = (message) => {
      console.log('New message received from socket:', JSON.stringify(message));
      
      setMessages(prev => {
        // Check for duplicates first
        if (prev.some(m => m._id === message._id)) {
          return prev;
        }
        
        // If it's a reply message, properly format the replyTo object
        if (message.replyTo) {
          console.log('Processing reply message from socket, replyTo:', message.replyTo);
          
          // Get message ID based on format
          const originalMessageId = typeof message.replyTo === 'string' 
            ? message.replyTo 
            : message.replyTo._id;
            
          // Find original message
          const originalMessage = prev.find(m => m._id === originalMessageId);
          
          if (originalMessage) {
            console.log('Found original message:', originalMessage.content.substring(0, 30));
            
            // Return array with the processed message added
            return [...prev, {
              ...message,
              replyTo: {
                _id: originalMessageId,
                content: originalMessage.content,
                sender: {
                  _id: originalMessage.sender._id || originalMessage.sender.id,
                  name: originalMessage.sender.name
                }
              }
            }];
          } else {
            console.log('Original message not found, using basic info');
            // Use whatever data we have in the replyTo object or placeholder
            return [...prev, {
              ...message,
              replyTo: {
                _id: originalMessageId,
                content: message.replyTo.content || 'Original message unavailable',
                sender: {
                  _id: message.replyTo.sender?._id || 'unknown',
                  name: message.replyTo.sender?.name || 'User'
                }
              }
            }];
          }
        }
        
        // For non-reply messages, just add to the array
        return [...prev, message];
      });
    };
    
    // Function to handle message deletions
    const handleMessageDeleted = ({ messageId }) => {
      console.log('Message deleted notification received:', messageId);
      setMessages(prev => prev.filter(msg => msg._id !== messageId));
    };
    
    // Add event listeners
    socket.on('new_message', handleNewMessage);
    socket.on('new-message', handleNewMessage);
    socket.on('message_deleted', handleMessageDeleted);
    socket.on('message-deleted', handleMessageDeleted);
    socket.on('broadcastDeleted', handleMessageDeleted);
    
    // Clean up
    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('new-message', handleNewMessage);
      socket.off('message_deleted', handleMessageDeleted);
      socket.off('message-deleted', handleMessageDeleted);
      socket.off('broadcastDeleted', handleMessageDeleted);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !currentUser) return;

    try {
      // If replying to a message
      if (replyingTo) {
        await replyToMessage(replyingTo._id, newMessage);
        setReplyingTo(null); // Clear reply state
      } else {
        // Regular message - fix API path to include /api prefix
        await api.post(`/api/chat/groups/${groupId}/messages`, {
          content: newMessage
        });
      }
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    }
  };

  // Function to handle replying to a message
  const handleReplyClick = (message) => {
    setReplyingTo(message);
    // Focus on the message input
    document.querySelector('#message-input')?.focus();
  };

  // Function to cancel replying
  const handleCancelReply = () => {
    setReplyingTo(null);
  };

  const handleLike = async (messageId) => {
    const userId = getUserId(currentUser);
    if (!userId) return;
    
    try {
      // Fix API path to include /api prefix
      await api.post(`/api/chat/messages/${messageId}/react`, { reaction: 'like' });
      
      // Update UI optimistically
      setMessages(prev => prev.map(msg => {
        if (msg._id === messageId) {
          // Add the current user's reaction if it doesn't exist
          const userReacted = msg.reactions?.some(r => {
            const reactionUserId = r.user?._id || r.user;
            return reactionUserId === userId && r.type === 'like';
          });
          
          if (!userReacted) {
            return {
              ...msg,
              reactions: [
                ...(msg.reactions || []),
                { user: userId, type: 'like' }
              ]
            };
          } else {
            // Remove the reaction if it exists
            return {
              ...msg,
              reactions: (msg.reactions || []).filter(r => {
                const reactionUserId = r.user?._id || r.user;
                return !(reactionUserId === userId && r.type === 'like');
              })
            };
          }
        }
        return msg;
      }));
    } catch (error) {
      console.error('Error liking message:', error);
      alert('Failed to react to message. Please try again.');
    }
  };

  // Add delete message functionality
  const handleDeleteMessage = async (messageId) => {
    if (!messageId || !currentUser) return;
    
    // Find the message in our state to determine if it's a broadcast
    const message = messages.find(m => m._id === messageId);
    
    if (!message) {
      console.error(`Message ${messageId} not found in state`);
      return;
    }
    
    // Set the message to delete and open the confirmation dialog
    setMessageToDelete(message);
    setDeleteDialogOpen(true);
  };

  // Function to handle confirming deletion in the dialog
  const confirmDelete = async () => {
    if (!messageToDelete) return;
    
    try {
      let response;
      
      // Use different endpoints based on message type
      if (messageToDelete.isBroadcast) {
        // Use broadcast delete endpoint for broadcasts
        response = await api.delete(`/api/chat/broadcast/${messageToDelete._id}`);
      } else {
        // Use the new POST endpoint for regular messages
        response = await api.post(`/api/chat/messages/${messageToDelete._id}/delete`, {});
      }
      
      if (response.status === 200) {
        console.log('Message deleted successfully');
        // Remove from UI immediately (socket will also trigger this)
        setMessages(prev => prev.filter(msg => msg._id !== messageToDelete._id));
      }
    } catch (error) {
      console.error('Error deleting message:', error.response?.data || error);
      // Show error with more details
      alert(`Failed to delete message: ${error.response?.data?.message || error.message}`);
    } finally {
      // Close the dialog and clear the message to delete
      setDeleteDialogOpen(false);
      setMessageToDelete(null);
    }
  };

  const replyToMessage = async (messageId, content) => {
    const userId = getUserId(currentUser);
    if (!userId || !content.trim()) return;
    
    try {
      console.log(`Sending reply to message ${messageId} with content: ${content}`);
      
      // Get the original message for reference
      const originalMessage = messages.find(m => m._id === messageId);
      console.log('Original message to reply to:', originalMessage);
      
      if (!originalMessage) {
        console.error('Original message not found');
        alert('Cannot reply to this message.');
        return;
      }
      
      // Create an optimistic update with a well-formatted replyTo structure
      const tempId = `temp-${Date.now()}`;
      const optimisticReply = {
        _id: tempId,
        content,
        sender: currentUser,
        group: groupId,
        createdAt: new Date().toISOString(),
        replyTo: {
          _id: messageId,
          content: originalMessage.content,
          sender: {
            _id: originalMessage.sender._id || originalMessage.sender.id,
            name: originalMessage.sender.name
          }
        },
        isOptimistic: true
      };
      
      // Add optimistic update to the UI immediately
      console.log('Adding optimistic reply to UI:', optimisticReply);
      setMessages(prev => [...prev, optimisticReply]);
      
      // Send to server
      const response = await api.post(`/api/chat/messages/${messageId}/reply`, { content });
      console.log('Reply API response:', response.data);
      
      if (response.status === 201) {
        const serverMessage = response.data.data || response.data;
        console.log('Server returned message:', serverMessage);
        
        // Replace optimistic update with the real message
        setMessages(prev => {
          // Remove the optimistic message
          const filtered = prev.filter(msg => msg._id !== tempId);
          
          // Create a well-formatted reply message with the server data but maintaining
          // our consistent reply structure
          const formattedMessage = {
            ...serverMessage,
            replyTo: {
              _id: messageId,
              content: originalMessage.content,
              sender: {
                _id: originalMessage.sender._id || originalMessage.sender.id,
                name: originalMessage.sender.name
              }
            }
          };
          
          // If server message is already in the list somehow, don't duplicate
          if (filtered.some(m => m._id === formattedMessage._id)) {
            return filtered;
          }
          
          console.log('Adding formatted reply to messages:', formattedMessage);
          return [...filtered, formattedMessage];
        });
      }
      
      // Clear reply mode UI state
      setNewMessage('');
      setReplyingTo(null);
    } catch (error) {
      console.error('Error sending reply:', error.response?.data || error);
      
      // Remove optimistic update on error
      setMessages(prev => prev.filter(m => !m.isOptimistic));
      
      alert(`Failed to send reply: ${error.response?.data?.message || error.message}`);
    }
  };

  const formatTime = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const isLikedByCurrentUser = (message) => {
    const userId = getUserId(currentUser);
    if (!userId || !message || !message.reactions) {
      return false;
    }
    return message.reactions.some(reaction => {
      const reactionUserId = reaction.user?._id || reaction.user;
      return reactionUserId === userId && reaction.type === 'like';
    });
  };

  const getLikeCount = (message) => {
    if (!message || !message.reactions) {
      return 0;
    }
    return message.reactions.filter(reaction => reaction.type === 'like').length || 0;
  };

  const getReplyToSenderName = (replyTo) => {
    if (!replyTo || !replyTo.sender) return 'User';
    return replyTo.sender.name || 'User';
  };

  const getReplyToContent = (replyTo) => {
    if (!replyTo || !replyTo.content) return 'Original message unavailable';
    return replyTo.content;
  };

  const renderMessage = (message, index) => {
    if (!message || !message.sender) {
      return null;
    }

    const userId = getUserId(currentUser);
    const senderId = message.sender._id || message.sender.id;
    const isCurrentUser = userId && senderId === userId;
    const isBroadcast = message.isBroadcast;
    
    if (isBroadcast) {
      return (
        <Card 
          id={`message-${message._id || index}`}
          key={message._id || index}
          elevation={1}
          sx={{ 
            my: 2, 
            mx: 1,
            borderLeft: '4px solid #f44336',
            bgcolor: '#fff9f9'
          }}
        >
          <CardContent sx={{ pb: '8px !important' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <Avatar 
                sx={{ bgcolor: 'error.main', width: 28, height: 28, mr: 1 }} 
                alt={message.sender.name || 'User'}
                src={message.sender.avatar}
              >
                <CampaignIcon fontSize="small" />
              </Avatar>
              <Typography variant="subtitle2" fontWeight="bold" color="error.main">
                Broadcast from {message.sender.name || 'User'}
              </Typography>
            </Box>
            
            <Typography variant="body2" sx={{ pl: 4, whiteSpace: 'pre-wrap' }}>
              {message.content}
            </Typography>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
              <Typography variant="caption" color="text.secondary">
                {formatTime(message.createdAt)}
              </Typography>
              
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                {/* Delete button for broadcasts */}
                {(isCurrentUser || currentUser.role === 'admin' || currentUser.role === 'coordinator' || 
                  (currentUser.role === 'guide' && message.group && message.group.guide === getUserId(currentUser))) && (
                  <Tooltip title="Delete">
                    <IconButton 
                      size="small" 
                      color="error"
                      onClick={() => handleDeleteMessage(message._id)}
                      sx={{ 
                        opacity: 0.6,
                        '&:hover': { opacity: 1 }
                      }}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
                
                <Tooltip title={isLikedByCurrentUser(message) ? "Unlike" : "Like"}>
                  <IconButton 
                    size="small" 
                    onClick={() => handleLike(message._id)}
                    color={isLikedByCurrentUser(message) ? "primary" : "default"}
                  >
                    <ThumbUp fontSize="small" />
                    {getLikeCount(message) > 0 && (
                      <Typography variant="caption" sx={{ ml: 0.5 }}>
                        {getLikeCount(message)}
                      </Typography>
                    )}
                  </IconButton>
                </Tooltip>
                <Tooltip title="Reply">
                  <IconButton 
                    size="small" 
                    onClick={() => handleReplyClick(message)}
                  >
                    <ReplyIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          </CardContent>
        </Card>
      );
    }
    
    return (
      <ListItem
        id={`message-${message._id || index}`}
        key={message._id || index}
        sx={{
          justifyContent: isCurrentUser ? 'flex-end' : 'flex-start',
          mb: 1,
          alignItems: 'flex-start'
        }}
      >
        {!isCurrentUser && (
          <Avatar
            sx={{ mt: 1, mr: 1, width: 32, height: 32 }}
            alt={message.sender.name || 'User'}
            src={message.sender.avatar}
          />
        )}
        
        <Box
          sx={{
            maxWidth: '70%',
            bgcolor: isCurrentUser ? 'rgba(25, 118, 210, 0.08)' : 'rgba(0, 0, 0, 0.03)',
            borderRadius: 2,
            p: 1.5,
            position: 'relative'
          }}
        >
          {!isCurrentUser && (
            <Typography variant="subtitle2" color="primary" gutterBottom>
              {message.sender.name || 'User'}
            </Typography>
          )}
          
          {message.replyTo && (
            <Box 
              sx={{ 
                bgcolor: 'rgba(33, 150, 243, 0.04)', 
                p: 1, 
                borderRadius: 1, 
                mb: 1,
                borderLeft: '3px solid rgba(33, 150, 243, 0.6)',
                position: 'relative',
                cursor: 'pointer',
                '&:hover': {
                  bgcolor: 'rgba(33, 150, 243, 0.08)',
                }
              }}
              onClick={() => {
                // Debugging output
                console.log('Reply clicked:', message);
                console.log('Looking for original message with ID:', message.replyTo._id);
                
                // For debugging
                console.log('Reply message structure:', message);
                console.log('Reply to structure:', message.replyTo);
                
                // Find and scroll to the original message
                const originalId = typeof message.replyTo === 'string' 
                  ? message.replyTo 
                  : message.replyTo._id;
                
                const originalMessageElement = document.getElementById(`message-${originalId}`);
                if (originalMessageElement) {
                  originalMessageElement.scrollIntoView({ behavior: 'smooth' });
                  // Add a highlight effect
                  originalMessageElement.style.backgroundColor = 'rgba(33, 150, 243, 0.1)';
                  setTimeout(() => {
                    originalMessageElement.style.backgroundColor = '';
                  }, 2000);
                } else {
                  console.log('Original message element not found in DOM');
                }
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
                <ReplyIcon fontSize="small" color="primary" sx={{ mr: 0.5, fontSize: '0.8rem', opacity: 0.7 }} />
                <Typography variant="caption" fontWeight="bold" color="primary" sx={{ opacity: 0.8 }}>
                  Reply to {getReplyToSenderName(message.replyTo)}
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ 
                maxHeight: '3em', 
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                pl: 1,
                borderLeft: '1px solid rgba(0,0,0,0.05)'
              }}>
                {getReplyToContent(message.replyTo)}
              </Typography>
            </Box>
          )}
          
          <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
            {message.content}
          </Typography>
          
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
            <Typography variant="caption" color="text.secondary">
              {formatTime(message.createdAt)}
            </Typography>
            
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {(isCurrentUser || currentUser.role === 'admin' || currentUser.role === 'coordinator' || 
                (currentUser.role === 'guide' && message.group && message.group.guide === getUserId(currentUser))) && (
                <Tooltip title="Delete">
                  <IconButton 
                    size="small" 
                    color="error"
                    onClick={() => handleDeleteMessage(message._id)}
                    sx={{ 
                      opacity: 0.6,
                      '&:hover': { opacity: 1 }
                    }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title={isLikedByCurrentUser(message) ? "Unlike" : "Like"}>
                <IconButton 
                  size="small" 
                  onClick={() => handleLike(message._id)}
                  color={isLikedByCurrentUser(message) ? "primary" : "default"}
                >
                  <ThumbUp fontSize="small" />
                  {getLikeCount(message) > 0 && (
                    <Typography variant="caption" sx={{ ml: 0.5 }}>
                      {getLikeCount(message)}
                    </Typography>
                  )}
                </IconButton>
              </Tooltip>
              <Tooltip title="Reply">
                <IconButton 
                  size="small" 
                  onClick={() => handleReplyClick(message)}
                >
                  <ReplyIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
        </Box>
        
        {isCurrentUser && (
          <Avatar
            sx={{ mt: 1, ml: 1, width: 32, height: 32 }}
            alt={currentUser?.name || 'User'}
            src={currentUser?.avatar}
          />
        )}
      </ListItem>
    );
  };

  return (
    <Paper sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Chat Header */}
      <Box sx={{ p: 2, bgcolor: 'primary.main', color: 'white' }}>
        <Typography variant="h6">Group Chat</Typography>
      </Box>

      {/* Messages Area */}
      <Box sx={{ 
        flexGrow: 1, 
        overflow: 'auto', 
        p: 2,
        display: 'flex',
        flexDirection: 'column'
      }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            height: '100%',
            flexDirection: 'column',
            p: 3
          }}>
            <Typography variant="body1" color="error" align="center" gutterBottom>
              {error}
            </Typography>
            <Typography variant="body2" color="text.secondary" align="center">
              If you believe this is a mistake, please contact your group guide or administrator.
            </Typography>
          </Box>
        ) : messages.length === 0 ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
            <Typography variant="body1" color="text.secondary">
              No messages yet. Start the conversation!
            </Typography>
          </Box>
        ) : (
          <List sx={{ width: '100%', p: 0 }}>
            {messages.map((message, index) => renderMessage(message, index))}
            <div ref={messagesEndRef} />
          </List>
        )}
      </Box>

      {/* Message Input */}
      <Box sx={{ p: 2, bgcolor: 'background.paper', borderTop: '1px solid', borderColor: 'divider' }}>
        {/* Reply indicator */}
        {replyingTo && (
          <Box 
            sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              p: 1, 
              mb: 1, 
              bgcolor: 'action.hover',
              borderRadius: 1
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <ReplyIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
              <Typography variant="body2" color="text.secondary">
                Replying to <b>{replyingTo.sender?.name || 'User'}</b>: {replyingTo.content.substring(0, 30)}
                {replyingTo.content.length > 30 ? '...' : ''}
              </Typography>
            </Box>
            <IconButton size="small" onClick={handleCancelReply}>
              <CancelIcon fontSize="small" />
            </IconButton>
          </Box>
        )}
        
        <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: 8 }}>
          <TextField
            id="message-input"
            fullWidth
            variant="outlined"
            placeholder={replyingTo ? "Type your reply..." : "Type a message..."}
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            size="small"
            disabled={!!error}
          />
          <IconButton 
            type="submit" 
            color="primary"
            disabled={!newMessage.trim() || !!error}
          >
            <SendIcon />
          </IconButton>
        </form>
      </Box>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setMessageToDelete(null);
        }}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <DialogTitle id="delete-dialog-title">
          Confirm Delete
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" id="delete-dialog-description">
            Are you sure you want to delete this message? This action cannot be undone.
          </Typography>
          {messageToDelete && (
            <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                "{messageToDelete.content.length > 100 
                  ? `${messageToDelete.content.substring(0, 100)}...` 
                  : messageToDelete.content}"
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => {
              setDeleteDialogOpen(false);
              setMessageToDelete(null);
            }}
            color="primary"
          >
            Cancel
          </Button>
          <Button 
            onClick={confirmDelete} 
            color="error" 
            variant="contained"
            autoFocus
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default GroupChat; 