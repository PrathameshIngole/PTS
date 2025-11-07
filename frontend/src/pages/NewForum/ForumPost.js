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
  Container,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Card,
  CardContent,
  List,
  Tooltip
} from '@mui/material';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbDownIcon from '@mui/icons-material/ThumbDown';
import ThumbUpOutlinedIcon from '@mui/icons-material/ThumbUpOutlined';
import ThumbDownOutlinedIcon from '@mui/icons-material/ThumbDownOutlined';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AnnouncementIcon from '@mui/icons-material/Announcement';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import CategoryIcon from '@mui/icons-material/Category'; 
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import FlagIcon from '@mui/icons-material/Flag';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import api from '../../services/api';
import { isValidObjectId } from '../../utils/validation';
import ErrorRedirect from '../../components/ErrorRedirect';

const ForumPost = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = useSelector(selectCurrentUser);
  
  // Determine if we're in create mode immediately to avoid any API calls
  const isCreateMode = id === 'create';
  
  // All state declarations - must be at the top level
  const [invalidId, setInvalidId] = useState(false);
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(!isCreateMode); // Don't show loading for create mode
  const [error, setError] = useState('');
  const [comment, setComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(isCreateMode);
  const [isEditing, setIsEditing] = useState(false);
  const [votingInProgress, setVotingInProgress] = useState(false);
  const [itemToDelete, setItemToDelete] = useState({ type: null, id: null });
  const [successMessage, setSuccessMessage] = useState('');
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  
  // Form data state
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'General',
    isAnnouncement: false,
    tags: []
  });
  
  // Initialize create mode if needed
  useEffect(() => {
    if (isCreateMode) {
      console.log('ForumPost: Create mode detected - setting up new post form');
      
      // Check for announcement query parameter
      const searchParams = new URLSearchParams(location.search);
      const isAnnouncement = searchParams.get('announcement') === 'true';
      
      // Initialize form directly (no API call needed)
      setFormData({
        title: '',
        content: '',
        category: 'General',
        isAnnouncement: isAnnouncement || false,
        tags: []
      });
      
      return;
    }
    
    // For non-create mode, validate ID
    if (!isValidObjectId(id)) {
      console.error('Invalid ID detected:', id);
      setInvalidId(true);
      setLoading(false);
      return;
    }
    
    // For valid IDs, we'll fetch the post data in the next effect
    console.log('ForumPost: Valid ObjectId detected, will fetch post data');
  }, [id, location.search, isCreateMode]);
  
  // Fetch post data (only for valid, non-create IDs)
  useEffect(() => {
    // Skip if in create mode or ID is invalid
    if (isCreateMode || invalidId) {
      return;
    }
    
    const fetchPost = async () => {
      try {        
        setLoading(true);
        setError('');
        
        console.log(`Fetching post with ID: ${id}`);
        
        const response = await api.get(`/forum/${id}`);
        console.log('Fetched post:', response.data);
        
        if (response.data && response.data.data) {
          setPost(response.data.data);
          
          // Initialize form data for editing
          setFormData({
            title: response.data.data.title || '',
            content: response.data.data.content || '',
            category: response.data.data.category || 'General',
            isAnnouncement: response.data.data.isAnnouncement || false,
            tags: response.data.data.tags || []
          });
        } else {
          throw new Error('Invalid post data received');
        }
      } catch (err) {
        console.error('Error fetching post:', err);
        setError('Failed to load post: ' + (err.response?.data?.message || err.message));
        
        // Redirect to forum index if post not found (404)
        if (err.response?.status === 404) {
          setTimeout(() => {
            navigate('/newforum');
          }, 2000);
        }
      } finally {
        setLoading(false);
      }
    };
    
    fetchPost();
  }, [id, navigate, invalidId, isCreateMode]);
  
  // Handle post form submission
  const handlePostSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.content.trim()) {
      setError('Title and content are required');
      return;
    }
    
    if (!currentUser) {
      setError('You must be logged in to create or edit posts');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      // Super simplified post data - only essential fields
      const minimalPostData = {
        title: formData.title.trim(),
        content: formData.content.trim(),
        category: formData.category || 'General',
        isAnnouncement: !!formData.isAnnouncement
      };
      
      // Only add tags if they exist and are valid
      if (formData.tags && Array.isArray(formData.tags) && formData.tags.length > 0) {
        minimalPostData.tags = formData.tags;
      }
      
      console.log('Submitting post data:', minimalPostData);
      
      let response;
      if (isCreating) {
        // Create new post with minimal data
        response = await api.post('/forum', minimalPostData);
        console.log('Create post response:', response.data);
      } else {
        // Update existing post
        response = await api.put(`/forum/${id}`, minimalPostData);
        console.log('Update post response:', response.data);
      }
      
      if (response.data && response.data.success) {
        // Navigate to the post page if creating a new post
        if (isCreating) {
          const newPostId = response.data.data._id;
          console.log(`Successfully created post with ID: ${newPostId}`);
          navigate(`/newforum/${newPostId}`, { replace: true });
        } else {
          // Update the post and exit edit mode
          setPost(response.data.data);
          setIsEditing(false);
        }
      } else {
        throw new Error(response.data?.message || 'Failed to save post');
      }
    } catch (err) {
      console.error('Error saving post:', err);
      const errorMsg = err.response?.data?.message || err.message;
      setError(`Failed to save post: ${errorMsg}. ${err.response?.status === 400 ? 'Please check that all required fields are filled correctly.' : ''}`);
    } finally {
      setLoading(false);
    }
  };
  
  // Handle form field changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };
  
  // Handle tags input (comma separated)
  const handleTagsChange = (e) => {
    const tagsInput = e.target.value;
    // Split by commas and trim each tag
    const tagsArray = tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag);
    
    setFormData(prev => ({
      ...prev,
      tags: tagsArray
    }));
  };
  
  // Render error redirect if ID is invalid
  if (invalidId) {
    return (
      <ErrorRedirect 
        message="Invalid Post ID" 
        redirectPath="/newforum" 
        redirectDelay={3}
      />
    );
  }

  // Create/Edit form
  if (isCreating || isEditing) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <IconButton 
            component={Link} 
            to={isCreating ? '/newforum' : `/newforum/${id}`}
            sx={{ mr: 2 }}
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h4">
            {isCreating ? 'Create New Discussion' : 'Edit Discussion'}
          </Typography>
        </Box>
        
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}
        
        <Paper sx={{ p: 3 }}>
          <form onSubmit={handlePostSubmit}>
            <TextField
              fullWidth
              label="Title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              required
              sx={{ mb: 3 }}
            />
            
            <TextField
              fullWidth
              multiline
              rows={8}
              label="Content"
              name="content"
              value={formData.content}
              onChange={handleInputChange}
              required
              sx={{ mb: 3 }}
            />
            
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
              <TextField
                select
                label="Category"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                sx={{ minWidth: 200 }}
                SelectProps={{
                  native: true
                }}
              >
                <option value="General">General</option>
                <option value="Questions">Questions</option>
                <option value="Feedback">Feedback</option>
                <option value="Help">Help</option>
                <option value="Suggestions">Suggestions</option>
              </TextField>
              
              <TextField
                label="Tags (comma separated)"
                value={formData.tags.join(', ')}
                onChange={handleTagsChange}
                helperText="E.g. question, frontend, help"
                sx={{ flexGrow: 1 }}
              />
              
              {(currentUser?.role === 'admin' || currentUser?.role === 'coordinator') && (
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Typography variant="body2" sx={{ mr: 1 }}>Announcement:</Typography>
                  <input
                    type="checkbox"
                    name="isAnnouncement"
                    checked={formData.isAnnouncement}
                    onChange={handleInputChange}
                  />
                </Box>
              )}
            </Box>
            
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={!formData.title.trim() || !formData.content.trim() || loading}
              >
                {loading ? <CircularProgress size={24} /> : (isCreating ? 'Create Post' : 'Save Changes')}
              </Button>
              
              <Button
                variant="outlined"
                component={Link}
                to={isCreating ? '/newforum' : `/newforum/${id}`}
              >
                Cancel
              </Button>
            </Box>
          </form>
        </Paper>
      </Container>
    );
  }

  // Loading state
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  
  // Error state
  if (error && !post) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button
          component={Link}
          to="/newforum"
          startIcon={<ArrowBackIcon />}
        >
          Back to Forum
        </Button>
      </Container>
    );
  }
  
  // Post not found
  if (!post) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          Post not found
        </Alert>
        <Button
          component={Link}
          to="/newforum"
          startIcon={<ArrowBackIcon />}
        >
          Back to Forum
        </Button>
      </Container>
    );
  }

  // Handle voting on posts
  const handleVote = async (voteType) => {
    if (!currentUser) {
      setError('You must be logged in to vote');
      return;
    }
    
    if (isCreating || isEditing || isCreateMode) return;
    if (votingInProgress) return;
    
    try {
      setVotingInProgress(true);
      const response = await api.post(`/forum/${id}/vote`, { voteType });
      
      if (response.data && response.data.success) {
        // Update the post with new vote counts
        setPost(prev => ({
          ...prev,
          upvotes: Array.from({ length: response.data.data.upvotes }, () => true),
          downvotes: Array.from({ length: response.data.data.downvotes }, () => true),
          userVote: response.data.data.userVote
        }));
      } else {
        throw new Error(response.data?.message || 'Failed to register vote');
      }
    } catch (err) {
      console.error('Error voting on post:', err);
      setError('Failed to register vote: ' + (err.response?.data?.message || err.message));
    } finally {
      setVotingInProgress(false);
    }
  };
  
  // Close success dialog
  const handleCloseSuccessDialog = () => {
    setSuccessDialogOpen(false);
  };
  
  // Handle comment submission
  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    
    if (!comment.trim()) return;
    if (!currentUser) {
      setError('You must be logged in to comment');
      return;
    }
    
    setSubmittingComment(true);
    setError('');
    setSuccessMessage('');
    
    try {
      console.log(`Submitting comment to post ${id} with content: ${comment}`);
      
      const response = await api.post(`/forum/${id}/comments`, { content: comment });
      console.log('Comment submission response:', response.data);
      
      if (response.data && response.data.success) {
        // Add the new comment to the post with author details
        const newComment = response.data.data.comment;
        
        if (newComment) {
          setPost(prev => ({
            ...prev,
            comments: [...(prev.comments || []), {
              ...newComment,
              author: newComment.author || {
                _id: currentUser._id,
                name: currentUser.name,
                profilePicture: currentUser.profilePicture
              }
            }]
          }));
        } else {
          console.error('New comment data is missing in the response');
        }
        
        // Clear the comment input and show success dialog
        setComment('');
        setSuccessMessage('Your comment has been posted successfully!');
        setSuccessDialogOpen(true);
        
        // Auto close dialog after 2 seconds
        setTimeout(() => {
          setSuccessDialogOpen(false);
        }, 2000);
      } else {
        throw new Error(response.data?.message || 'Failed to add comment');
      }
    } catch (err) {
      console.error('Error adding comment:', err);
      setError('Failed to add comment: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingComment(false);
    }
  };
  
  // Delete confirmation dialog functions
  const handleDeleteClick = (type, id) => {
    setItemToDelete({ type, id });
    setDeleteDialogOpen(true);
  };
  
  const handleDelete = async () => {
    if (!itemToDelete.type || !itemToDelete.id) {
      setDeleteDialogOpen(false);
      return;
    }
    
    setLoading(true);
    
    try {
      if (itemToDelete.type === 'post') {
        await api.delete(`/forum/${itemToDelete.id}`);
        navigate('/newforum');
      } else if (itemToDelete.type === 'comment') {
        const response = await api.delete(`/forum/${id}/comments/${itemToDelete.id}`);
        
        if (response.data && response.data.success) {
          // Remove the deleted comment from the post
          setPost(prev => ({
            ...prev,
            comments: prev.comments.filter(comment => comment._id !== itemToDelete.id)
          }));
        } else {
          throw new Error(response.data?.message || 'Failed to delete comment');
        }
      }
    } catch (err) {
      console.error(`Error deleting ${itemToDelete.type}:`, err);
      setError(`Failed to delete ${itemToDelete.type}: ` + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
      setDeleteDialogOpen(false);
      setItemToDelete({ type: null, id: null });
    }
  };
  
  // Permissions check functions
  const canModifyPost = () => {
    if (!currentUser || !post) return false;
    
    return (
      currentUser._id === post.author?._id ||
      ['admin', 'coordinator'].includes(currentUser.role)
    );
  };
  
  const canModifyComment = (comment) => {
    if (!currentUser || !comment) return false;
    
    return (
      currentUser._id === comment.author?._id ||
      ['admin', 'coordinator'].includes(currentUser.role)
    );
  };
  
  // Post detail view
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Button
          component={Link}
          to="/newforum"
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
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      <Paper sx={{ p: 3, mb: 4 }}>
        <Box sx={{ mb: 2 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mb: 2 }}>
            {post.isAnnouncement && (
              <Chip
                icon={<AnnouncementIcon />}
                label="Announcement"
                color="warning"
                size="small"
              />
            )}
            
            {post.category && (
              <Chip
                icon={<CategoryIcon />}
                label={post.category}
                variant="outlined"
                size="small"
              />
            )}
            
            {post.isSolved && (
              <Chip
                icon={<CheckCircleIcon />}
                label="Solved"
                color="success"
                size="small"
              />
            )}
          </Box>
          
          <Typography variant="h4" gutterBottom>
            {post.title}
          </Typography>
          
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
            <Avatar
              src={post.author?.profilePicture}
              alt={post.author?.name || 'Unknown User'}
              sx={{ width: 40, height: 40, mr: 2 }}
            >
              {post.author?.name ? post.author.name.charAt(0).toUpperCase() : 'U'}
            </Avatar>
            <Box>
              <Typography variant="subtitle1">
                {post.author?.name || 'Unknown User'}
                {post.author?.role && (
                  <Chip
                    label={post.author.role}
                    size="small"
                    variant="outlined"
                    sx={{ ml: 1, height: 20, fontSize: '0.7rem' }}
                  />
                )}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Posted {new Date(post.createdAt).toLocaleString()}
                {post.updatedAt !== post.createdAt && ' (edited)'}
              </Typography>
            </Box>
          </Box>
          
          <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-wrap' }}>
            {post.content}
          </Typography>
          
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 3 }}>
            {post.tags && Array.isArray(post.tags) && post.tags.map((tag, index) => (
              <Chip 
                key={`${tag}-${index}`} 
                icon={<LocalOfferIcon />}
                label={tag} 
                size="small" 
                variant="outlined"
              />
            ))}
          </Box>
          
          <Divider sx={{ my: 2 }} />
          
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Tooltip title="Upvote">
                <IconButton
                  onClick={() => handleVote('upvote')}
                  color={post.userVote === 'upvote' ? 'primary' : 'default'}
                  disabled={!currentUser || votingInProgress}
                >
                  {post.userVote === 'upvote' ? <ThumbUpIcon /> : <ThumbUpOutlinedIcon />}
                </IconButton>
              </Tooltip>
              <Typography sx={{ mx: 0.5 }} color="primary.main">
                {post.upvotes?.length || 0}
              </Typography>
              
              <Tooltip title="Downvote">
                <IconButton
                  onClick={() => handleVote('downvote')}
                  color={post.userVote === 'downvote' ? 'error' : 'default'}
                  disabled={!currentUser || votingInProgress}
                >
                  {post.userVote === 'downvote' ? <ThumbDownIcon /> : <ThumbDownOutlinedIcon />}
                </IconButton>
              </Tooltip>
              <Typography sx={{ mx: 0.5 }} color="error.main">
                {post.downvotes?.length || 0}
              </Typography>
              
              <Typography sx={{ ml: 2, color: 'text.secondary' }}>
                Net: {(post.upvotes?.length || 0) - (post.downvotes?.length || 0)}
              </Typography>
            </Box>
            
            <Box>
              <Button
                startIcon={<FlagIcon />}
                variant="text"
                size="small"
                onClick={() => alert('This feature is coming soon!')}
              >
                Report
              </Button>
            </Box>
          </Box>
        </Box>
      </Paper>
      
      <Box sx={{ mb: 4 }}>
        <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
          <ChatBubbleOutlineIcon sx={{ mr: 1 }} />
          Comments ({post.comments?.length || 0})
        </Typography>
        
        {currentUser ? (
          <Paper sx={{ p: 3, mb: 3 }}>
            <form onSubmit={handleCommentSubmit}>
              <TextField
                fullWidth
                multiline
                minRows={3}
                placeholder="Add your comment..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                sx={{ mb: 2 }}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={!comment.trim() || submittingComment}
              >
                {submittingComment ? <CircularProgress size={24} /> : 'Post Comment'}
              </Button>
            </form>
          </Paper>
        ) : (
          <Alert severity="info" sx={{ mb: 3 }}>
            Please <Link to="/login">log in</Link> to post comments
          </Alert>
        )}
        
        {post.comments && post.comments.length > 0 ? (
          <List sx={{ p: 0 }}>
            {post.comments.map((comment) => (
              <Paper key={comment._id} sx={{ mb: 2, p: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Avatar
                      src={comment.author?.profilePicture}
                      alt={comment.author?.name || 'Unknown User'}
                      sx={{ width: 32, height: 32, mr: 1 }}
                    >
                      {comment.author?.name ? comment.author.name.charAt(0).toUpperCase() : 'U'}
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle2">
                        {comment.author?.name || 'Unknown User'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(comment.createdAt).toLocaleString()}
                      </Typography>
                    </Box>
                  </Box>
                  
                  {canModifyComment(comment) && (
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => handleDeleteClick('comment', comment._id)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>
                
                <Typography variant="body1" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>
                  {comment.content}
                </Typography>
              </Paper>
            ))}
          </List>
        ) : (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body1" color="text.secondary">
              No comments yet. Be the first to comment!
            </Typography>
          </Box>
        )}
      </Box>
      
      {/* Delete confirmation dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <DialogTitle>
          Delete {itemToDelete.type === 'post' ? 'Post' : 'Comment'}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this {itemToDelete.type}? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Success Dialog */}
      <Dialog
        open={successDialogOpen}
        onClose={handleCloseSuccessDialog}
        PaperProps={{
          sx: {
            bgcolor: 'success.light',
            color: 'white',
            borderRadius: 2
          }
        }}
      >
        <DialogContent sx={{ py: 2, display: 'flex', alignItems: 'center' }}>
          <CheckCircleIcon sx={{ mr: 1 }} />
          <DialogContentText sx={{ color: 'white', m: 0 }}>
            {successMessage}
          </DialogContentText>
        </DialogContent>
      </Dialog>
    </Container>
  );
};

export default ForumPost; 