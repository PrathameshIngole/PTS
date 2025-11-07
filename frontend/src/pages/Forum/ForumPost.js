import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Avatar,
  Button,
  TextField,
  Divider,
  IconButton,
  Chip,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Container,
  DialogContentText,
} from '@mui/material';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser, selectAuthLoading } from '../../redux/slices/authSlice';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbDownIcon from '@mui/icons-material/ThumbDown';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AnnouncementIcon from '@mui/icons-material/Announcement';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import api from '../../services/api';

const ForumPost = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = useSelector(selectCurrentUser);
  const authLoading = useSelector(selectAuthLoading);
  
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [comment, setComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [postToDelete, setPostToDelete] = useState(null);
  const [itemToDelete, setItemToDelete] = useState({ type: null, id: null });
  const [isEditing, setIsEditing] = useState(false);
  
  // Used for create/edit mode
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'general',
    isAnnouncement: false
  });
  
  useEffect(() => {
    const fetchPost = async () => {
      try {
        setLoading(true);
        setError('');
        
        // Handle create route
        if (id === 'create') {
          console.log('Creating new post');
          
          // Wait for auth state to be loaded
          if (authLoading) {
            console.log('Waiting for auth state to load...');
            return;
          }
          
          if (!currentUser) {
            console.log('No current user, redirecting to login');
            navigate('/login', { state: { from: '/forum/create' } });
            return;
          }
          
          setIsCreating(true);
          setPost({
            title: '',
            content: '',
            author: currentUser,
            isAnnouncement: false,
            attachments: [],
            comments: [],
            lastActivity: [],
            createdAt: new Date(),
            updatedAt: new Date()
          });
          setLoading(false);
          return;
        }
        
        // Handle existing post
        if (id) {
          console.log(`Fetching post with ID: ${id}`);
          try {
            const response = await api.get(`/forum/${id}`);
            console.log('Post response:', response.data);
            
            if (response.data) {
              setPost(response.data);
            } else {
              setError('Post not found');
            }
          } catch (error) {
            console.error('Error fetching post:', error);
            if (id === 'create') {
              // Don't show error for create route
              setPost({
                title: '',
                content: '',
                author: currentUser,
                isAnnouncement: false,
                attachments: [],
                comments: [],
                lastActivity: [],
                createdAt: new Date(),
                updatedAt: new Date()
              });
            } else {
              setError('Error loading post');
              setError(error.response?.data?.message || 'Error loading discussion');
            }
          }
        }
      } catch (error) {
        console.error('Error in fetchPost:', error);
        setError('An unexpected error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [id, currentUser, authLoading, navigate]);
  
  const handleVote = async (type) => {
    try {
      if (!id || id === 'create' || !post?._id) {
        console.error('Cannot vote on a post that is being created or has no ID');
        return;
      }
      
      console.log(`Voting ${type} on post ${post._id}`);
      console.log('Current user:', currentUser);
      
      if (!currentUser || !currentUser._id) {
        setError('You must be logged in to vote');
        return;
      }
      
      const response = await api.post(`/forum/${post._id}/vote`, { voteType: type });
      console.log('Vote response:', response.data);
      
      if (response.data.success) {
        const { upvotes, downvotes, userVote } = response.data.data;
        setPost(prevPost => ({
          ...prevPost,
          upvotes: Array(upvotes).fill(currentUser._id),
          downvotes: Array(downvotes).fill(currentUser._id),
          userVote
        }));
      } else {
        setError(response.data.message || 'Error voting on post');
      }
    } catch (err) {
      console.error('Error voting:', err);
      setError(err.response?.data?.message || 'Error voting on post');
    }
  };
  
  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    
    if (!id || id === 'create' || !post?._id) {
      console.error('Cannot comment on a post that is being created or has no ID');
      return;
    }
    
    if (!currentUser || !currentUser._id) {
      setError('You must be logged in to comment');
      return;
    }
    
    setSubmittingComment(true);
    try {
      console.log(`Submitting comment on post ${post._id}:`, comment);
      console.log('Current user:', currentUser);
      
      const response = await api.post(`/forum/${post._id}/comments`, { content: comment });
      console.log('Comment response:', response.data);
      
      if (response.data.success) {
        const { comment: newComment, commentsCount } = response.data.data;
        setPost(prevPost => ({
          ...prevPost,
          comments: [...(prevPost.comments || []), newComment],
          commentsCount
        }));
        setComment('');
      } else {
        setError('Error posting comment: ' + (response.data.message || 'Unknown error'));
      }
    } catch (err) {
      console.error('Error posting comment:', err);
      setError(err.response?.data?.message || 'Error posting comment');
    } finally {
      setSubmittingComment(false);
    }
  };
  
  const handleDeletePost = async () => {
    try {
      setLoading(true);
      const response = await api.delete(`/forum/${id}`);

      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to delete post');
      }

      navigate('/forum');
    } catch (error) {
      console.error('Error deleting post:', error);
      setError(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
      setDeleteDialogOpen(false);
      setPostToDelete(null);
    }
  };

  const handleDeleteClick = (type, id) => {
    setItemToDelete({ type, id });
    setDeleteDialogOpen(true);
  };

  const handleDeleteComment = async (commentId) => {
    try {
      setCommentToDelete(commentId);
      setDeleteDialogOpen(true);
    } catch (error) {
      console.error('Error preparing to delete comment:', error);
    }
  };

  const confirmDeleteComment = async () => {
    try {
      const response = await api.delete(`/forum/${id}/comments/${commentToDelete}`);
      if (response.data.success) {
        setPost(prevPost => ({
          ...prevPost,
          comments: prevPost.comments.filter(c => c._id !== commentToDelete),
          commentsCount: response.data.data.commentsCount
        }));
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
    } finally {
      setDeleteDialogOpen(false);
      setCommentToDelete(null);
    }
  };
  
  const canModifyPost = () => {
    return currentUser?._id === post?.author?._id || 
           currentUser?.role === 'coordinator' || 
           currentUser?.role === 'admin';
  };

  const canModifyComment = (comment) => {
    return currentUser?._id === comment?.author?._id || 
           currentUser?.role === 'coordinator' || 
           currentUser?.role === 'admin';
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!post?.title?.trim()) {
      setError('Title is required');
      return;
    }
    
    if (!post?.content?.trim()) {
      setError('Content is required');
      return;
    }
    
    try {
      setLoading(true);
      setError('');
      
      // Format the post data
      const postData = {
        title: post.title.trim(),
        content: post.content.trim(),
        isAnnouncement: post.isAnnouncement || false
      };
      
      let response;
      
      if (isCreating || !post._id) {
        // Create new post
        response = await api.post('/forum', postData);
        console.log('Created post:', response.data);
        if (response.data.data) {
          alert('Post created successfully!');
          navigate('/forum');
        } else {
          setError('Failed to create post: Invalid response format');
        }
      } else {
        // Update existing post
        response = await api.put(`/forum/${post._id}`, postData);
        console.log('Updated post:', response.data);
        if (response.data.data) {
          alert('Post updated successfully!');
          navigate('/forum');
        } else {
          setError('Failed to update post: Invalid response format');
        }
      }
    } catch (error) {
      console.error('Error saving post:', error);
      const errorMessage = error.response?.data?.message || error.message;
      setError(`Failed to save post: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };
  
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };
  
  const handleSavePost = async (e) => {
    e.preventDefault();
    
    // Validate form data
    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }
    
    if (!formData.content.trim()) {
      setError('Content is required');
      return;
    }
    
    setLoading(true);
    try {
      let response;
      
      if (id === 'create') {
        // Create new post
        response = await api.post('/forum', formData);
      } else {
        // Update existing post
        response = await api.put(`/forum/${id}`, formData);
      }
      
      if (response.data && response.data.success) {
        if (id === 'create') {
          navigate(`/forum/${response.data.data._id}`);
        } else {
          setPost(response.data.data);
          setIsEditing(false);
        }
      } else {
        setError('Failed to save post');
      }
    } catch (err) {
      console.error('Error saving post:', err);
      setError('Failed to save post: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };
  
  const handleDelete = async () => {
    setDeleteDialogOpen(false);
    
    if (!itemToDelete.type || !itemToDelete.id) {
      return;
    }
    
    setLoading(true);
    try {
      let response;
      
      if (itemToDelete.type === 'post') {
        response = await api.delete(`/forum/${itemToDelete.id}`);
        if (response.data && response.data.success) {
          navigate('/forum');
        }
      } else if (itemToDelete.type === 'comment') {
        response = await api.delete(`/forum/${id}/comments/${itemToDelete.id}`);
        if (response.data && response.data.success) {
          // Remove comment from post
          setPost(prev => ({
            ...prev,
            comments: prev.comments.filter(comment => comment._id !== itemToDelete.id)
          }));
        }
      }
    } catch (err) {
      console.error('Error deleting item:', err);
      setError(`Failed to delete ${itemToDelete.type}: ` + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
      setItemToDelete({ type: null, id: null });
    }
  };
  
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  
  if (error && !isCreating) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }
  
  if (!post && !isCreating) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">Post not found</Alert>
      </Box>
    );
  }
  
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Button
          component={Link}
          to="/forum"
          startIcon={<ArrowBackIcon />}
          sx={{ mr: 2 }}
        >
          Back to Forum
        </Button>
        
        {canModifyPost() && (
          <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
            <Button 
              startIcon={<EditIcon />}
              variant="outlined"
              onClick={() => setIsEditing(true)}
            >
              Edit
            </Button>
            <Button 
              startIcon={<DeleteIcon />}
              variant="outlined"
              color="error"
              onClick={() => handleDeleteClick('post', id)}
            >
              Delete
            </Button>
          </Box>
        )}
      </Box>

      {isCreating ? (
        <Paper sx={{ p: 3 }}>
          <form onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="Title"
              value={post?.title || ''}
              onChange={(e) => setPost(prev => ({ ...prev, title: e.target.value }))}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              multiline
              rows={6}
              label="Content"
              value={post?.content || ''}
              onChange={(e) => setPost(prev => ({ ...prev, content: e.target.value }))}
              sx={{ mb: 2 }}
            />
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={!post?.title?.trim() || !post?.content?.trim()}
            >
              Create Post
            </Button>
          </form>
        </Paper>
      ) : (
        <>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Avatar 
                src={post?.author?.profilePicture || ''} 
                alt={post?.author?.username || post?.author?.name || 'Unknown User'}
                sx={{ mr: 2 }}
              />
              <Box>
                <Typography variant="subtitle1">
                  {post?.author ? (post.author.username || post.author.name || 'Unknown User') : 'Unknown User'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {new Date(post?.createdAt).toLocaleDateString()}
                </Typography>
              </Box>
            </Box>

            <Typography variant="body1" sx={{ mb: 2 }}>
              {post?.content}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Button
                startIcon={<ThumbUpIcon />}
                onClick={() => handleVote('upvote')}
                variant={post?.userVote === 'upvote' ? 'contained' : 'outlined'}
                color="primary"
              >
                {post?.upvotes?.length || 0}
              </Button>
              <Button
                startIcon={<ThumbDownIcon />}
                onClick={() => handleVote('downvote')}
                variant={post?.userVote === 'downvote' ? 'contained' : 'outlined'}
                color="error"
              >
                {post?.downvotes?.length || 0}
              </Button>
            </Box>
          </Paper>

          <Typography variant="h6" sx={{ mb: 2 }}>
            Comments ({post?.commentsCount || post?.comments?.length || 0})
          </Typography>

          <Paper sx={{ p: 3, mb: 3 }}>
            <form onSubmit={handleCommentSubmit}>
              <TextField
                fullWidth
                multiline
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment..."
                sx={{ mb: 2 }}
              />
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={!comment.trim() || submittingComment}
              >
                {submittingComment ? <CircularProgress size={24} /> : 'Post Comment'}
              </Button>
            </form>
          </Paper>

          {post?.comments && post?.comments.length > 0 ? (
            <List>
              {post?.comments.map((comment) => (
                <Paper key={comment._id} style={{ marginBottom: 16, padding: 16 }}>
                  <Box display="flex" alignItems="center" mb={1}>
                    <Avatar 
                      src={comment.author?.profilePicture || ''}
                      alt={comment.author?.username || 'Unknown User'}
                    />
                    <Box ml={1}>
                      <Typography variant="subtitle2">
                        {comment.author ? (comment.author.username || comment.author.name || 'Unknown User') : 'Unknown User'}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {new Date(comment.createdAt).toLocaleString()}
                      </Typography>
                    </Box>
                    {(currentUser?._id === comment.author?._id || currentUser?.role === 'admin') && (
                      <Box ml="auto">
                        <IconButton 
                          size="small" 
                          color="error" 
                          onClick={() => handleDeleteComment(comment._id)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Box>
                    )}
                  </Box>
                  <Typography variant="body1">{comment.content}</Typography>
                </Paper>
              ))}
            </List>
          ) : (
            <Typography variant="body2" color="textSecondary">No comments yet</Typography>
          )}
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        aria-labelledby="delete-dialog-title"
      >
        <DialogTitle id="delete-dialog-title">Delete Post</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this {itemToDelete.type}? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} color="primary">
            Cancel
          </Button>
          <Button 
            onClick={handleDelete} 
            color="error" 
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ForumPost; 