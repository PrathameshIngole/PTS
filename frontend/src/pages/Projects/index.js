import React, { useEffect, useState } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Card, 
  CardContent, 
  Grid,
  Chip,
  TextField,
  InputAdornment,
  MenuItem,
  IconButton,
  Pagination,
  CircularProgress,
  Alert,
  Select,
  FormControl,
  InputLabel,
  Divider
} from '@mui/material';
import { Add as AddIcon, Search as SearchIcon, Clear as ClearIcon } from '@mui/icons-material';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchProjects, 
  selectAllProjects, 
  selectProjectsStatus, 
  selectProjectsError,
  selectProjectsPagination
} from '../../redux/slices/projectSlice';
import { selectCurrentUser } from '../../redux/slices/authSlice';

// Status chip colors
const statusColors = {
  active: 'success',
  pending: 'warning',
  completed: 'primary',
  archived: 'default'
};

const Projects = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const projects = useSelector(selectAllProjects);
  const status = useSelector(selectProjectsStatus);
  const error = useSelector(selectProjectsError);
  const pagination = useSelector(selectProjectsPagination);
  const currentUser = useSelector(selectCurrentUser);
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [searchField, setSearchField] = useState(''); // '' means search all fields
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  
  // Load projects on component mount and when filters change
  useEffect(() => {
    dispatch(fetchProjects({ 
      status: statusFilter, 
      search: searchTerm,
      searchField: searchField,
      page, 
      limit: 10 
    }));
  }, [dispatch, statusFilter, searchTerm, searchField, page]);
  
  // Handle search input change
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setPage(1); // Reset to first page when search changes
  };
  
  // Handle search field change
  const handleSearchFieldChange = (e) => {
    setSearchField(e.target.value);
    setPage(1); // Reset to first page when search field changes
  };
  
  // Clear search
  const handleClearSearch = () => {
    setSearchTerm('');
    setPage(1);
  };
  
  // Handle status filter change
  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setPage(1); // Reset to first page when filter changes
  };
  
  // Handle pagination change
  const handlePageChange = (event, value) => {
    setPage(value);
  };
  
  // Navigate to project detail
  const handleProjectClick = (projectId) => {
    navigate(`/projects/${projectId}`);
  };
  
  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Projects</Typography>
        
        {/* Allow both coordinators and guides to create projects */}
        {(currentUser?.role === 'coordinator' || currentUser?.role === 'guide') && (
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            component={Link}
            to="/projects/create"
          >
            Create Project
          </Button>
        )}
      </Box>
      
      <Box sx={{ mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={5} lg={6}>
            <TextField
              fullWidth
              variant="outlined"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={handleSearchChange}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
                endAdornment: searchTerm && (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={handleClearSearch}>
                      <ClearIcon />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              size="small"
            />
          </Grid>
          <Grid item xs={6} md={3.5} lg={3}>
            <FormControl fullWidth variant="outlined" size="small">
              <InputLabel id="search-field-label">Search By</InputLabel>
              <Select
                labelId="search-field-label"
                value={searchField}
                onChange={handleSearchFieldChange}
                label="Search By"
              >
                <MenuItem value="">All Fields</MenuItem>
                <MenuItem value="Title">Project Title</MenuItem>
                <MenuItem value="Guide">Guide Name</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={6} md={3.5} lg={3}>
            <FormControl fullWidth variant="outlined" size="small">
              <InputLabel id="status-filter-label">Status</InputLabel>
              <Select
                labelId="status-filter-label"
                value={statusFilter}
                onChange={handleStatusChange}
                label="Status"
              >
                <MenuItem value="">All Statuses</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="completed">Completed</MenuItem>
                <MenuItem value="archived">Archived</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Box>
      
      {/* Loading, error states and project list */}
      {status === 'loading' && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      )}
      
      {status === 'failed' && (
        <Alert 
          severity="error" 
          sx={{ mb: 3 }}
          action={
            error?.message === 'Authentication required. Please log in.' ? (
              <Button color="inherit" size="small" onClick={() => navigate('/login')}>
                Login
              </Button>
            ) : null
          }
        >
          {typeof error === 'string' 
            ? error 
            : (error?.message || 'Failed to load projects. Please try again.')}
        </Alert>
      )}
      
      {status === 'succeeded' && projects.length === 0 && (
        <Box sx={{ textAlign: 'center', my: 4, p: 3, border: '1px dashed', borderColor: 'divider', borderRadius: 1 }}>
          <Typography variant="h6" color="textSecondary">
            No projects found
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            {searchTerm ? 
              `No results match your search "${searchTerm}" ${searchField ? `in ${searchField.toLowerCase()}` : ''}` : 
              statusFilter ? 
              `No projects with status "${statusFilter}"` :
              'Create a new project to get started'}
          </Typography>
          {searchTerm && (
            <Button 
              variant="outlined" 
              size="small" 
              onClick={handleClearSearch} 
              sx={{ mt: 2 }}
            >
              Clear Search
            </Button>
          )}
        </Box>
      )}
      
      {status === 'succeeded' && projects.length > 0 && (
        <>
          <Grid container spacing={3}>
            {projects.map((project) => (
              <Grid item xs={12} sm={6} md={4} key={project.id}>
                <Card 
                  sx={{ 
                    height: '100%', 
                    display: 'flex', 
                    flexDirection: 'column',
                    cursor: 'pointer',
                    '&:hover': { boxShadow: 6 }
                  }}
                  onClick={() => handleProjectClick(project.id)}
                >
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                      <Typography variant="h6" component="div" sx={{ fontWeight: 'bold' }}>
                        {project.title}
                      </Typography>
                      <Chip 
                        label={project.status} 
                        size="small"
                        color={statusColors[project.status] || 'default'}
                      />
                    </Box>
                    
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {project.description.length > 100 
                        ? `${project.description.substring(0, 100)}...` 
                        : project.description}
                    </Typography>
                    
                    <Divider sx={{ my: 1 }} />
                    
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
                      <Typography variant="body2">
                        Coordinator: {project.coordinator?.name || 'Unassigned'}
                      </Typography>
                      <Typography variant="body2">
                        Groups: {project.groupCount || 0}/{project.maxGroups}
                      </Typography>
                    </Box>
                    
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        Guide: {project.guide?.name || 'Unassigned'}
                      </Typography>
                    </Box>
                    
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        {new Date(project.startDate).toLocaleDateString()} - {new Date(project.endDate).toLocaleDateString()}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        
          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <Pagination 
                count={pagination.totalPages}
                page={page}
                onChange={handlePageChange}
                color="primary"
                showFirstButton
                showLastButton
              />
            </Box>
          )}
        </>
      )}
    </Box>
  );
};

export default Projects; 