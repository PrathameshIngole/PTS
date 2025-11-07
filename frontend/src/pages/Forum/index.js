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
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Badge,
  Alert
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
import AnnouncementIcon from '@mui/icons-material/Announcement';
import CategoryIcon from '@mui/icons-material/Category';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import ForumIcon from '@mui/icons-material/Forum';
import api from '../../services/api';

const Forum = () => {
  const user = useSelector(selectCurrentUser);
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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
  
  // Fetch forum data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');
        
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
        
        // Check if we have a valid posts array in the response
        if (response.data) {
          if (Array.isArray(response.data.posts)) {
            setPosts(response.data.posts);
            setTotalPages(response.data.totalPages || Math.ceil(response.data.total / POSTS_PER_PAGE));
          } else if (Array.isArray(response.data)) {
            // Handle case where posts are directly in the response.data
            setPosts(response.data);
            setTotalPages(1); // Default if not provided
          } else {
            console.error('Invalid posts response format:', response.data);
            setPosts([]);
          }
        } else {
          console.error('Empty response data');
          setPosts([]);
        }
        
        // Fetch categories - ignore errors, this is a non-critical feature
        try {
          const categoriesResponse = await api.get('/forum/categories');
          if (categoriesResponse.data && categoriesResponse.data.data) {
            setCategories(categoriesResponse.data.data);
          } else {
            console.log('Categories endpoint not available or empty data');
            setCategories([]);
          }
        } catch (categoryError) {
          console.log('Categories endpoint not available:', categoryError.message);
          setCategories([]);
        }
        
        // Fetch popular tags - ignore errors, this is a non-critical feature
        try {
          const tagsResponse = await api.get('/forum/tags');
          if (tagsResponse.data && tagsResponse.data.data) {
            setPopularTags(tagsResponse.data.data);
          } else {
            console.log('Tags endpoint not available or empty data');
            setPopularTags([]);
          }
        } catch (tagError) {
          console.log('Tags endpoint not available:', tagError.message);
          setPopularTags([]);
        }
      } catch (error) {
        console.error('Error fetching forum data:', error);
        setError('Failed to load forum posts. Please try again later.');
        setPosts([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [page, searchTerm, activeTab, sortBy]);
  
  // Apply filters and sort
  useEffect(() => {
    let result = [...posts];
    
    // Apply tab filter (safely)
    if (activeTab === 1) { // Announcements
      result = result.filter(post => post?.isAnnouncement);
    } else if (activeTab === 2) { // Unanswered
      result = result.filter(post => !post?.isSolved);
    } else if (activeTab === 3 && user?._id) { // My Posts - check if user exists
      result = result.filter(post => post?.author?._id === user?._id);
    }
    
    // Apply search filter (safely)
    if (searchTerm) {
      result = result.filter(
        post => 
          post?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          post?.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          post?.author?.name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Apply sorting (safely)
    if (sortBy === 'recent') {
      result.sort((a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0));
    } else if (sortBy === 'popular') {
      result.sort((a, b) => ((b?.upvotes?.length || 0) - (b?.downvotes?.length || 0)) - 
                           ((a?.upvotes?.length || 0) - (a?.downvotes?.length || 0)));
    } else if (sortBy === 'comments') {
      result.sort((a, b) => (b?.comments?.length || 0) - (a?.comments?.length || 0));
    }
    
    // Calculate total pages
    setTotalPages(Math.max(1, Math.ceil(result.length / POSTS_PER_PAGE)));
    
    // Paginate results
    const startIndex = (page - 1) * POSTS_PER_PAGE;
    const endIndex = startIndex + POSTS_PER_PAGE;
    setFilteredPosts(result.slice(startIndex, endIndex));
  }, [posts, activeTab, searchTerm, sortBy, page, user]);
  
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
  };
  
  const handlePageChange = (event, value) => {
    setPage(value);
    window.scrollTo(0, 0);
  };
  
  const clearFilters = () => {
    setSearchTerm('');
    setSortBy('recent');
    setPage(1);
  };
  
  const handleCreatePost = () => {
    navigate('/forum/create');
  };
  
  // Safe getter for comment count
  const getCommentCount = (post) => {
    return post?.comments?.length || post?.commentCount || 0;
  }
  
  // Safe getter for vote count
  const getVoteCount = (post) => {
    return (post?.upvotes?.length || 0) - (post?.downvotes?.length || 0);
  }
  
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  
  return (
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
                >
                  Clear Filters
                </Button>
              </Box>
            </Box>
          </Paper>
          
          {filteredPosts.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 5 }}>
              <ForumIcon color="disabled" sx={{ fontSize: 60 }} />
              <Typography variant="h6" color="textSecondary" sx={{ mt: 2 }}>
                No posts found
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
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        {post?.isAnnouncement && (
                          <AnnouncementIcon color="primary" sx={{ mr: 1 }} />
                        )}
                        <Typography variant="h6" component={Link} to={`/forum/${post?._id}`} sx={{ textDecoration: 'none', color: 'inherit' }}>
                          {post?.title || 'Untitled Post'}
                        </Typography>
                        {post?.isSolved && (
                          <Chip 
                            label="Solved" 
                            color="success" 
                            size="small" 
                            sx={{ ml: 1 }}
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
                    
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                      <Avatar 
                        src={post?.author?.profilePicture} 
                        alt={post?.author?.name || 'User'}
                        sx={{ width: 24, height: 24, mr: 1 }}
                      >
                        {post?.author?.name ? post.author.name.charAt(0) : 'U'}
                      </Avatar>
                      <Typography variant="body2" color="text.secondary">
                        {post?.author?.name || 'Unknown User'} • {post?.createdAt ? new Date(post.createdAt).toLocaleDateString() : 'Unknown Date'}
                      </Typography>
                    </Box>
                    
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {post?.tags && Array.isArray(post.tags) && post.tags.map((tag, index) => (
                        <Chip 
                          key={`${tag}-${index}`} 
                          label={tag} 
                          size="small" 
                          variant="outlined"
                          sx={{ borderRadius: 1 }} 
                        />
                      ))}
                    </Box>
                  </CardContent>
                  
                  <Divider />
                  
                  <CardActions sx={{ justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <IconButton disabled>
                        <Badge badgeContent={getVoteCount(post)} color={getVoteCount(post) > 0 ? "primary" : getVoteCount(post) < 0 ? "error" : "default"}>
                          <ThumbUpIcon fontSize="small" />
                        </Badge>
                      </IconButton>
                      <IconButton disabled>
                        <Badge badgeContent={getCommentCount(post)} color="primary">
                          <ChatIcon fontSize="small" />
                        </Badge>
                      </IconButton>
                    </Box>
                    
                    <Button
                      component={Link}
                      to={`/forum/${post?._id}`}
                      size="small"
                      endIcon={<VisibilityIcon />}
                    >
                      View Discussion
                    </Button>
                  </CardActions>
                </Card>
              ))}
              
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                <Pagination 
                  count={totalPages} 
                  page={page} 
                  onChange={handlePageChange} 
                  color="primary" 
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
            <List dense>
              {categories.slice(0, 5).map((category, index) => (
                <ListItem 
                  key={`${category.name}-${index}`} 
                  button 
                  onClick={() => setCategoryFilter(category.name)}
                  selected={categoryFilter === category.name}
                >
                  <ListItemIcon>
                    <CategoryIcon />
                  </ListItemIcon>
                  <ListItemText 
                    primary={category.name} 
                    secondary={`${category.count || 0} posts`} 
                  />
                </ListItem>
              ))}
              {categories.length > 5 && (
                <ListItem button component={Link} to="/forum/categories">
                  <ListItemText 
                    primary="View all categories" 
                    sx={{ color: 'primary.main', textAlign: 'center' }} 
                  />
                </ListItem>
              )}
              {categories.length === 0 && (
                <ListItem>
                  <ListItemText 
                    primary="No categories available" 
                    sx={{ color: 'text.secondary', textAlign: 'center' }} 
                  />
                </ListItem>
              )}
            </List>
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
                  onClick={() => setTagFilter(tag.name)}
                  variant={tagFilter === tag.name ? "filled" : "outlined"}
                  color={tagFilter === tag.name ? "primary" : "default"}
                  sx={{ mb: 0.7 }}
                />
              ))}
              {popularTags.length > 15 && (
                <Link to="/forum/tags" style={{ textDecoration: 'none' }}>
                  <Typography color="primary" variant="body2">
                    View all tags
                  </Typography>
                </Link>
              )}
              {popularTags.length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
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
              to="/forum/create?type=announcement"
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
              • Mark helpful responses as answers
            </Typography>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Forum; 