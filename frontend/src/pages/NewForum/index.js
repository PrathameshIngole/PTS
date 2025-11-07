import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  CircularProgress,
  Paper,
  InputBase,
  IconButton,
  Divider,
  Avatar,
  Tab,
  Tabs,
  FormControl,
  Select,
  MenuItem,
  Pagination,
  Alert,
  Container
} from '@mui/material';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import { Link, useNavigate } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ChatIcon from '@mui/icons-material/Chat';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbDownIcon from '@mui/icons-material/ThumbDown';
import AnnouncementIcon from '@mui/icons-material/Announcement';
import CategoryIcon from '@mui/icons-material/Category';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import ForumIcon from '@mui/icons-material/Forum';
import api from '../../services/api';

// Add a validation function at the top of the file, before the component
const isValidPostId = (id) => {
  // Special case for create page
  if (id === 'create') return true;
  
  // Regular validation for MongoDB ObjectIds
  return id && id !== 'undefined' && id !== 'null' && /^[0-9a-fA-F]{24}$/.test(id);
};

const NewForum = () => {
  const user = useSelector(selectCurrentUser);
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [posts, setPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [popularTags, setPopularTags] = useState([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const POSTS_PER_PAGE = 10;

  // Process fetched posts to ensure they all have valid IDs
  const processPostsData = (postsData) => {
    if (!Array.isArray(postsData)) return [];
    
    // Filter out posts with invalid IDs
    return postsData.filter(post => post && isValidPostId(post._id));
  };

  // Fetch forum posts and metadata
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch posts
        const response = await api.get('/forum', {
          params: {
            page,
            limit: POSTS_PER_PAGE,
            search: searchTerm,
            announcements: activeTab === 1 ? 'true' : undefined,
            sort: sortBy
          }
        });
        
        console.log('Posts response:', response.data);
        
        // Process the posts response
        if (response.data) {
          if (Array.isArray(response.data.posts)) {
            // Process posts to ensure valid IDs
            const validPosts = processPostsData(response.data.posts);
            setPosts(validPosts);
            setTotalPages(response.data.totalPages || Math.ceil(response.data.total / POSTS_PER_PAGE));
          } else if (Array.isArray(response.data)) {
            // Process posts to ensure valid IDs
            const validPosts = processPostsData(response.data);
            setPosts(validPosts);
            setTotalPages(Math.ceil(response.data.length / POSTS_PER_PAGE));
          } else {
            console.error('Invalid forum posts response format:', response.data);
            setPosts([]);
            setError('Unable to load forum posts. Invalid data format.');
          }
        } else {
          console.error('Empty forum posts response');
          setPosts([]);
          setError('No forum data received from server.');
        }
        
        // Fetch categories
        try {
          const categoriesResponse = await api.get('/forum/categories');
          if (categoriesResponse.data && categoriesResponse.data.data) {
            setCategories(categoriesResponse.data.data);
          } else {
            console.log('Categories endpoint returned invalid data');
            setCategories([
              { name: 'General', count: 0 },
              { name: 'Announcements', count: 0 },
              { name: 'Questions', count: 0 },
              { name: 'Feedback', count: 0 }
            ]);
          }
        } catch (categoryError) {
          console.error('Error fetching categories:', categoryError);
          setCategories([
            { name: 'General', count: 0 },
            { name: 'Announcements', count: 0 },
            { name: 'Questions', count: 0 },
            { name: 'Feedback', count: 0 }
          ]);
        }
        
        // Fetch tags
        try {
          const tagsResponse = await api.get('/forum/tags');
          if (tagsResponse.data && tagsResponse.data.data) {
            setPopularTags(tagsResponse.data.data);
          } else {
            console.log('Tags endpoint returned invalid data');
            setPopularTags([
              { name: 'help', count: 0 },
              { name: 'question', count: 0 },
              { name: 'bug', count: 0 },
              { name: 'feature', count: 0 },
              { name: 'discussion', count: 0 }
            ]);
          }
        } catch (tagError) {
          console.error('Error fetching tags:', tagError);
          setPopularTags([
            { name: 'help', count: 0 },
            { name: 'question', count: 0 },
            { name: 'bug', count: 0 },
            { name: 'feature', count: 0 },
            { name: 'discussion', count: 0 }
          ]);
        }
      } catch (error) {
        console.error('Error fetching forum data:', error);
        setError('Failed to load forum data: ' + (error.response?.data?.message || error.message));
        setPosts([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [page, searchTerm, activeTab, sortBy]);

  // Apply filters and sorting to posts
  useEffect(() => {
    let result = [...posts];
    
    // Filter by tab
    if (activeTab === 1) { // Announcements
      result = result.filter(post => post?.isAnnouncement);
    } else if (activeTab === 2) { // Unanswered
      result = result.filter(post => !post?.isSolved);
    } else if (activeTab === 3 && user?._id) { // My Posts
      result = result.filter(post => post?.author?._id === user?._id);
    }
    
    // Filter by search term
    if (searchTerm) {
      result = result.filter(post => 
        post?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post?.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post?.author?.name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Filter by category
    if (categoryFilter) {
      result = result.filter(post => post?.category === categoryFilter);
    }
    
    // Filter by tag
    if (tagFilter) {
      result = result.filter(post => post?.tags?.includes(tagFilter));
    }
    
    // Apply sorting
    if (sortBy === 'recent') {
      result.sort((a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0));
    } else if (sortBy === 'popular') {
      result.sort((a, b) => {
        const aVotes = (a?.upvotes?.length || 0) - (a?.downvotes?.length || 0);
        const bVotes = (b?.upvotes?.length || 0) - (b?.downvotes?.length || 0);
        return bVotes - aVotes;
      });
    } else if (sortBy === 'comments') {
      result.sort((a, b) => (b?.comments?.length || 0) - (a?.comments?.length || 0));
    }
    
    // Update totalPages based on filtered results
    setTotalPages(Math.max(1, Math.ceil(result.length / POSTS_PER_PAGE)));
    
    // Apply pagination
    const start = (page - 1) * POSTS_PER_PAGE;
    const end = start + POSTS_PER_PAGE;
    setFilteredPosts(result.slice(start, end));
  }, [posts, activeTab, searchTerm, sortBy, categoryFilter, tagFilter, page, user]);

  // Event handlers
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    setPage(1);
  };
  
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setPage(1);
  };
  
  const handleSortChange = (e) => {
    setSortBy(e.target.value);
    setPage(1);
  };
  
  const handleCategoryClick = (category) => {
    setCategoryFilter(prevCategory => prevCategory === category ? '' : category);
    setPage(1);
  };
  
  const handleTagClick = (tag) => {
    setTagFilter(prevTag => prevTag === tag ? '' : tag);
    setPage(1);
  };
  
  const handlePageChange = (event, value) => {
    setPage(value);
    window.scrollTo(0, 0);
  };
  
  const clearFilters = () => {
    setSearchTerm('');
    setCategoryFilter('');
    setTagFilter('');
    setSortBy('recent');
    setPage(1);
  };
  
  const handleCreatePost = () => {
    // Navigate directly to the create page without any unnecessary API calls
    console.log('Navigating to create post page');
    navigate('/newforum/create', { 
      replace: true,  // Replace current history entry to prevent back issues
      state: null     // Ensure no previous state is carried over
    });
  };
  
  // Utility functions
  const getCommentCount = (post) => {
    return post?.comments?.length || post?.commentCount || 0;
  };
  
  const getUpvoteCount = (post) => {
    return post?.upvotes?.length || 0;
  };
  
  const getDownvoteCount = (post) => {
    return post?.downvotes?.length || 0;
  };
  
  const getNetVoteCount = (post) => {
    return getUpvoteCount(post) - getDownvoteCount(post);
  };

  // Add a safe navigation function
  const handlePostNavigation = (postId, state = {}) => {
    if (isValidPostId(postId)) {
      navigate(`/newforum/${postId}`, { state });
    } else {
      console.error('Prevented navigation to invalid post ID:', postId);
      // Optionally show an error toast/message to the user
    }
  };

  // Loading state
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4">Forum</Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={handleCreatePost}
          >
            New Discussion
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Grid container spacing={3}>
          <Grid item xs={12} md={9}>
            <Paper elevation={1} sx={{ mb: 3 }}>
              <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                <Tabs 
                  value={activeTab} 
                  onChange={handleTabChange}
                  variant="scrollable"
                  scrollButtons="auto"
                >
                  <Tab label="All Posts" id="forum-tab-0" />
                  <Tab 
                    label="Announcements" 
                    id="forum-tab-1" 
                    icon={<AnnouncementIcon />} 
                    iconPosition="start"
                  />
                  <Tab 
                    label="Unanswered" 
                    id="forum-tab-2" 
                    icon={<ChatIcon />} 
                    iconPosition="start"
                  />
                  <Tab 
                    label="My Posts" 
                    id="forum-tab-3" 
                    icon={<ForumIcon />} 
                    iconPosition="start"
                  />
                </Tabs>
              </Box>
              
              <Box sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', mb: 2 }}>
                  <Paper
                    component="form"
                    sx={{ p: '2px 4px', display: 'flex', alignItems: 'center', width: '100%' }}
                    onSubmit={(e) => e.preventDefault()}
                  >
                    <InputBase
                      sx={{ ml: 1, flex: 1 }}
                      placeholder="Search in forum..."
                      value={searchTerm}
                      onChange={handleSearchChange}
                    />
                    <IconButton type="button" sx={{ p: '10px' }} aria-label="search">
                      <SearchIcon />
                    </IconButton>
                  </Paper>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="subtitle1" sx={{ mr: 1 }}>
                      Sort By
                    </Typography>
                    <FormControl size="small">
                      <Select
                        value={sortBy}
                        onChange={handleSortChange}
                        displayEmpty
                        sx={{ minWidth: 120 }}
                      >
                        <MenuItem value="recent">Most Recent</MenuItem>
                        <MenuItem value="popular">Most Popular</MenuItem>
                        <MenuItem value="comments">Most Comments</MenuItem>
                      </Select>
                    </FormControl>
                  </Box>
                  
                  <Button
                    variant="outlined"
                    onClick={clearFilters}
                    size="small"
                    disabled={!searchTerm && !categoryFilter && !tagFilter && sortBy === 'recent'}
                  >
                    Clear Filters
                  </Button>
                </Box>
                
                {(categoryFilter || tagFilter) && (
                  <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                    <Typography variant="body2">Active Filters:</Typography>
                    {categoryFilter && (
                      <Chip 
                        label={`Category: ${categoryFilter}`} 
                        onDelete={() => setCategoryFilter('')}
                        size="small"
                        color="primary"
                      />
                    )}
                    {tagFilter && (
                      <Chip 
                        label={`Tag: ${tagFilter}`} 
                        onDelete={() => setTagFilter('')}
                        size="small"
                        color="primary"
                      />
                    )}
                  </Box>
                )}
              </Box>
            </Paper>
            
            {filteredPosts.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 5 }}>
                <ForumIcon color="disabled" sx={{ fontSize: 60 }} />
                <Typography variant="h6" color="textSecondary" sx={{ mt: 2 }}>
                  No posts found matching your criteria
                </Typography>
                <Button
                  variant="contained"
                  color="primary"
                  startIcon={<AddIcon />}
                  onClick={handleCreatePost}
                  sx={{ mt: 2 }}
                >
                  Start a New Discussion
                </Button>
              </Box>
            ) : (
              <>
                {filteredPosts.map((post) => (
                  <Card key={post?._id || `post-${Math.random()}`} sx={{ mb: 2, transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-3px)', boxShadow: 3 } }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                          {post?.isAnnouncement && (
                            <Chip
                              icon={<AnnouncementIcon />}
                              label="Announcement"
                              size="small"
                              color="warning"
                            />
                          )}
                          <Typography 
                            variant="h6" 
                            component={isValidPostId(post?._id) ? Link : 'span'} 
                            to={isValidPostId(post?._id) ? `/newforum/${post._id}` : undefined} 
                            sx={{ textDecoration: 'none', color: 'inherit', cursor: isValidPostId(post?._id) ? 'pointer' : 'default' }}
                            onClick={() => !isValidPostId(post?._id) && console.error('Invalid post ID detected in title click:', post?._id)}
                          >
                            {post?.title || 'Untitled Post'}
                          </Typography>
                          {post?.isSolved && (
                            <Chip 
                              label="Solved" 
                              color="success" 
                              size="small"
                            />
                          )}
                        </Box>
                        <Box>
                          {post?.category && (
                            <Chip 
                              label={post.category} 
                              size="small" 
                              color="primary" 
                              variant="outlined"
                              onClick={() => handleCategoryClick(post.category)}
                            />
                          )}
                        </Box>
                      </Box>
                      
                      <Typography 
                        variant="body2" 
                        color="text.secondary"
                        sx={{
                          mb: 2,
                          display: '-webkit-box',
                          overflow: 'hidden',
                          WebkitBoxOrient: 'vertical',
                          WebkitLineClamp: 2,
                        }}
                      >
                        {post?.content || 'No content'}
                      </Typography>
                      
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <Avatar 
                          src={post?.author?.profilePicture} 
                          alt={post?.author?.name || 'User'}
                          sx={{ width: 32, height: 32, mr: 1 }}
                        >
                          {post?.author?.name ? post.author.name.charAt(0).toUpperCase() : 'U'}
                        </Avatar>
                        <Box>
                          <Typography variant="subtitle2">
                            {post?.author?.name || 'Unknown User'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {post?.createdAt ? new Date(post.createdAt).toLocaleString() : 'Unknown date'}
                          </Typography>
                        </Box>
                      </Box>
                      
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {post?.tags && Array.isArray(post.tags) && post.tags.map((tag, index) => (
                          <Chip 
                            key={`${tag}-${index}`} 
                            label={tag} 
                            size="small" 
                            variant={tagFilter === tag ? "filled" : "outlined"}
                            color={tagFilter === tag ? "primary" : "default"}
                            onClick={() => handleTagClick(tag)}
                            sx={{ borderRadius: 1 }} 
                          />
                        ))}
                      </Box>
                    </CardContent>
                    
                    <Divider />
                    
                    <CardActions sx={{ justifyContent: 'space-between' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <IconButton 
                          onClick={() => isValidPostId(post?._id) && navigate(`/newforum/${post._id}`, { state: { voteAction: 'upvote' } })}
                          color={getNetVoteCount(post) > 0 ? "primary" : "default"}
                          disabled={!isValidPostId(post?._id)}
                        >
                          <ThumbUpIcon fontSize="small" />
                          <Typography variant="caption" sx={{ ml: 0.5 }}>
                            {getUpvoteCount(post)}
                          </Typography>
                        </IconButton>
                        <IconButton 
                          onClick={() => isValidPostId(post?._id) && navigate(`/newforum/${post._id}`, { state: { voteAction: 'downvote' } })}
                          color={getDownvoteCount(post) > 0 ? "error" : "default"}
                          disabled={!isValidPostId(post?._id)}
                        >
                          <ThumbDownIcon fontSize="small" />
                          <Typography variant="caption" sx={{ ml: 0.5 }}>
                            {getDownvoteCount(post)}
                          </Typography>
                        </IconButton>
                        <IconButton
                          onClick={() => isValidPostId(post?._id) && navigate(`/newforum/${post._id}`, { state: { focusComment: true } })}
                          color={getCommentCount(post) > 0 ? "primary" : "default"}
                          disabled={!isValidPostId(post?._id)}
                        >
                          <ChatIcon fontSize="small" />
                          <Typography variant="caption" sx={{ ml: 0.5 }}>
                            {getCommentCount(post)}
                          </Typography>
                        </IconButton>
                      </Box>
                      
                      {isValidPostId(post?._id) ? (
                        <Button
                          component={Link}
                          to={`/newforum/${post._id}`}
                          size="small"
                          endIcon={<VisibilityIcon />}
                          variant="text"
                        >
                          View Discussion
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          endIcon={<VisibilityIcon />}
                          variant="text"
                          disabled
                        >
                          Cannot View
                        </Button>
                      )}
                    </CardActions>
                  </Card>
                ))}
                
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                  <Pagination 
                    count={totalPages} 
                    page={page} 
                    onChange={handlePageChange} 
                    color="primary" 
                    showFirstButton 
                    showLastButton
                  />
                </Box>
              </>
            )}
          </Grid>
          
          <Grid item xs={12} md={3}>
            <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                Categories
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {categories.slice(0, 5).map((category, index) => (
                  <Chip
                    key={`${category.name}-${index}`}
                    icon={<CategoryIcon />}
                    label={`${category.name} (${category.count || 0})`}
                    onClick={() => handleCategoryClick(category.name)}
                    variant={categoryFilter === category.name ? "filled" : "outlined"}
                    color={categoryFilter === category.name ? "primary" : "default"}
                    sx={{ justifyContent: 'flex-start' }}
                  />
                ))}
                {categories.length === 0 && (
                  <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                    No categories available
                  </Typography>
                )}
              </Box>
            </Paper>
            
            <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                Popular Tags
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.7 }}>
                {popularTags.slice(0, 15).map((tag, index) => (
                  <Chip 
                    key={`${tag.name}-${index}`} 
                    icon={<LocalOfferIcon />} 
                    label={tag.name} 
                    size="small" 
                    onClick={() => handleTagClick(tag.name)}
                    variant={tagFilter === tag.name ? "filled" : "outlined"}
                    color={tagFilter === tag.name ? "primary" : "default"}
                    sx={{ mb: 0.7 }}
                  />
                ))}
                {popularTags.length === 0 && (
                  <Typography variant="body2" color="text.secondary" sx={{ py: 1, width: '100%', textAlign: 'center' }}>
                    No tags available
                  </Typography>
                )}
              </Box>
            </Paper>
            
            {user?.role === 'coordinator' && (
              <Button
                fullWidth
                variant="contained"
                color="warning"
                startIcon={<AnnouncementIcon />}
                component={Link}
                to="/newforum/create?announcement=true"
                sx={{ mb: 3 }}
              >
                Create Announcement
              </Button>
            )}
            
            <Paper elevation={1} sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                Forum Guidelines
              </Typography>
              <Typography variant="body2" paragraph>
                • Be respectful and constructive in discussions
              </Typography>
              <Typography variant="body2" paragraph>
                • Use appropriate categories for your posts
              </Typography>
              <Typography variant="body2" paragraph>
                • Add relevant tags to help others find your post
              </Typography>
              <Typography variant="body2" paragraph>
                • Check if your question has already been answered
              </Typography>
              <Typography variant="body2">
                • Mark helpful responses as answers when resolved
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
};

export default NewForum; 