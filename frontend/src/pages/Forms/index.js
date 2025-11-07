import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Container,
  Grid,
  Card,
  CardContent,
  CardActions,
  Tooltip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Divider,
  Chip,
  CircularProgress,
  Alert,
  Snackbar,
  FormControl,
  InputLabel,
  Select,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Checkbox,
  FormHelperText
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser, refresh } from '../../redux/slices/authSlice';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import ViewListIcon from '@mui/icons-material/ViewList';
import RefreshIcon from '@mui/icons-material/Refresh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import GroupRemoveIcon from '@mui/icons-material/GroupRemove';
import api from '../../services/api';

const FormsPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateDefaultDialog, setShowCreateDefaultDialog] = useState(false);
  const [createDefaultLoading, setCreateDefaultLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });
  
  // For the department selection when allocating guides
  const [allocateFormId, setAllocateFormId] = useState(null);
  const [showAllocateDialog, setShowAllocateDialog] = useState(false);
  const [selectedDepartments, setSelectedDepartments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [allocateLoading, setAllocateLoading] = useState(false);
  const [allocateResults, setAllocateResults] = useState(null);
  const [showResultsDialog, setShowResultsDialog] = useState(false);
  
  // Add confirmation dialog for deleting forms
  const [deleteFormId, setDeleteFormId] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  
  // Add new state for removing guides
  const [showRemoveGuidesDialog, setShowRemoveGuidesDialog] = useState(false);
  const [removeGuidesFormId, setRemoveGuidesFormId] = useState(null);
  const [removeAllGuides, setRemoveAllGuides] = useState(false);
  const [groupsWithGuides, setGroupsWithGuides] = useState([]);
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [removeGuidesLoading, setRemoveGuidesLoading] = useState(false);
  const [showRemoveResultsDialog, setShowRemoveResultsDialog] = useState(false);
  const [removeResults, setRemoveResults] = useState(null);
  
  // Add state for student year selection
  const [studentYear, setStudentYear] = useState('');
  
  useEffect(() => {
    // Fetch user's forms
    if (user) {
      fetchForms();
      fetchDepartments();
      
      // Check if a form was just deleted (from session storage)
      const formDeleted = sessionStorage.getItem('form_deleted');
      if (formDeleted === 'true') {
        // Remove the flag
        sessionStorage.removeItem('form_deleted');
        
        // Show success message
        setSnackbar({
          open: true,
          message: 'Form deleted successfully',
          severity: 'success'
        });
      }
    }
  }, [user]);
  
  const fetchForms = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check if user exists before making request
      if (!user) {
        console.log('User not found, waiting for user data...');
        setLoading(false);
        return;
      }
      
      const response = await api.get('/forms');
      setForms(response.data.data || []);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching forms:', err);
      setError('Failed to fetch forms. Please try again.');
      setLoading(false);
    }
  };
  
  const fetchDepartments = async () => {
    try {
      // Only fetch if user is available
      if (!user) return;
      
      const response = await api.get('/users/departments');
      setDepartments(response.data.data || []);
    } catch (err) {
      console.error('Error fetching departments:', err);
      // Set a comprehensive default list in case the API fails
      setDepartments([
        'Computer Science', 
        'Information Technology', 
        'Electronics and Telecommunication', 
        'Mechanical', 
        'Civil',
        'Other'
      ]);
    }
  };
  
  const handleCreateDefaultForm = async () => {
    try {
      setCreateDefaultLoading(true);
      
      // Refresh auth before creating form
      if (!user) {
        console.log('User not found, refreshing auth...');
        await dispatch(refresh());
      }
      
      // Include the studentYear in the API request if selected
      const response = await api.post('/forms/default', {
        studentYear: studentYear || undefined
      });
      
      // Add the new form to the list
      setForms([...forms, response.data.data]);
      
      setCreateDefaultLoading(false);
      setShowCreateDefaultDialog(false);
      // Reset the year selection
      setStudentYear('');
      setSnackbar({
        open: true,
        message: 'Default form created successfully',
        severity: 'success'
      });
    } catch (err) {
      console.error('Error creating default form:', err);
      setCreateDefaultLoading(false);
      setSnackbar({
        open: true,
        message: err.response?.data?.error || 'Failed to create default form',
        severity: 'error'
      });
    }
  };
  
  const handleViewResponses = (formId) => {
    navigate(`/forms/${formId}/responses`);
  };
  
  const handleAllocateGuides = async () => {
    try {
      setAllocateLoading(true);
      
      // Refresh auth before allocating guides
      if (!user) {
        console.log('User not found, refreshing auth...');
        await dispatch(refresh());
      }
      
      // Make the API request without reAllocate flag to use initial allocation mode
      const response = await api.post(`/forms/${allocateFormId}/allocate`, {
        departments: selectedDepartments.length > 0 ? selectedDepartments : undefined
      });
      
      setAllocateResults(response.data.data);
      setShowAllocateDialog(false);
      setShowResultsDialog(true);
      setAllocateLoading(false);
      
      // Refresh forms to update status
      fetchForms();
    } catch (err) {
      console.error('Error allocating guides:', err);
      setAllocateLoading(false);
      setSnackbar({
        open: true,
        message: err.response?.data?.error || 'Failed to allocate guides',
        severity: 'error'
      });
    }
  };
  
  const handleResetAllGuideAssignments = async () => {
    try {
      setAllocateLoading(true);
      
      // Call the API to remove all guide assignments from this form
      await api.post(`/forms/${allocateFormId}/remove-guides`);
      
      setAllocateLoading(false);
      setShowAllocateDialog(false);
      
      setSnackbar({
        open: true,
        message: 'All guide assignments have been reset successfully.',
        severity: 'success'
      });
      
      // Refresh forms to update status
      fetchForms();
    } catch (err) {
      console.error('Error resetting guide assignments:', err);
      setAllocateLoading(false);
      setSnackbar({
        open: true,
        message: err.response?.data?.error || 'Failed to reset guide assignments',
        severity: 'error'
      });
    }
  };
  
  const handleCloseSnackbar = () => {
    setSnackbar({
      ...snackbar,
      open: false
    });
  };
  
  const handleRetry = () => {
    dispatch(refresh())
      .then(() => {
        fetchForms();
        fetchDepartments();
      });
  };
  
  const handleDeleteForm = async () => {
    if (!deleteFormId) return;
    
    try {
      setDeleteLoading(true);
      
      await api.delete(`/forms/${deleteFormId}`);
      
      // Remove the deleted form from the list
      setForms(forms.filter(form => form._id !== deleteFormId));
      
      setDeleteLoading(false);
      setShowDeleteDialog(false);
      setSnackbar({
        open: true,
        message: 'Form deleted successfully',
        severity: 'success'
      });
    } catch (err) {
      console.error('Error deleting form:', err);
      setDeleteLoading(false);
      setSnackbar({
        open: true,
        message: err.response?.data?.error || 'Failed to delete form',
        severity: 'error'
      });
    }
  };
  
  // Add function to fetch groups with guides for a specific form
  const fetchGroupsWithGuides = async (formId) => {
    try {
      setRemoveGuidesLoading(true);
      
      // Get responses for this form
      const responsesResponse = await api.get(`/forms/${formId}/responses`);
      const responses = responsesResponse.data.data;
      
      // Filter to only get responses with assigned groups and guides
      const assignedResponses = responses.filter(r => 
        r.groupAssigned && 
        r.guideAssigned && 
        typeof r.groupAssigned === 'string' &&
        typeof r.guideAssigned === 'string'
      );
      
      console.log(`Found ${assignedResponses.length} responses with assigned guides`);
      
      if (assignedResponses.length === 0) {
        setSnackbar({
          open: true,
          message: 'No assigned guides found for this form',
          severity: 'info'
        });
        setRemoveGuidesLoading(false);
        return false;
      }
      
      // Fetch unique groups that have guides assigned
      const groupIds = [...new Set(assignedResponses.map(r => r.groupAssigned))];
      
      console.log('Group IDs to fetch:', groupIds);
      
      if (groupIds.length === 0) {
        setSnackbar({
          open: true,
          message: 'No valid group IDs found for this form',
          severity: 'info'
        });
        setRemoveGuidesLoading(false);
        return false;
      }
      
      // Fetch group details
      const groupsPromises = groupIds.map(id => api.get(`/groups/${id}`));
      const groupsResponses = await Promise.all(groupsPromises);
      
      const groups = groupsResponses
        .map(response => response.data.data)
        .filter(group => group && group.guide); // Only include groups with assigned guides
      
      console.log(`Found ${groups.length} groups with guides to display`);
      
      setGroupsWithGuides(groups);
      setRemoveGuidesLoading(false);
      return groups.length > 0;
    } catch (error) {
      console.error('Error fetching groups with guides:', error);
      setSnackbar({
        open: true,
        message: error.response?.data?.message || error.response?.data?.error || 'Error fetching groups with guides',
        severity: 'error'
      });
      setRemoveGuidesLoading(false);
      return false;
    }
  };
  
  // Add function to handle opening the remove guides dialog
  const handleOpenRemoveGuidesDialog = async (formId) => {
    setRemoveGuidesFormId(formId);
    setRemoveAllGuides(false);
    setSelectedGroups([]);
    
    const hasGroups = await fetchGroupsWithGuides(formId);
    if (hasGroups) {
      setShowRemoveGuidesDialog(true);
    }
  };
  
  // Add function to handle removing guides
  const handleRemoveGuides = async () => {
    try {
      setRemoveGuidesLoading(true);
      
      // Prepare request body based on selection
      const requestBody = removeAllGuides === true 
        ? { removeAll: true } 
        : { groupIds: selectedGroups };
      
      console.log('Sending request to remove guides:', JSON.stringify(requestBody));
      
      // Call API
      const response = await api.post(`/forms/${removeGuidesFormId}/remove-guides`, requestBody);
      
      setRemoveResults(response.data.data);
      setShowRemoveGuidesDialog(false);
      setShowRemoveResultsDialog(true);
      setRemoveGuidesLoading(false);
      
      // Refresh forms to update status
      fetchForms();
    } catch (error) {
      console.error('Error removing guides:', error);
      setRemoveGuidesLoading(false);
      setSnackbar({
        open: true,
        message: error.response?.data?.message || error.response?.data?.error || 'Error removing guides',
        severity: 'error'
      });
    }
  };
  
  // Add function to handle selecting groups
  const handleSelectGroup = (groupId) => {
    setSelectedGroups(prev => {
      if (prev.includes(groupId)) {
        return prev.filter(id => id !== groupId);
      } else {
        return [...prev, groupId];
      }
    });
  };
  
  // Add function to toggle between select all/none
  const handleToggleSelectAll = () => {
    if (selectedGroups.length === groupsWithGuides.length) {
      setSelectedGroups([]);
    } else {
      setSelectedGroups(groupsWithGuides.map(group => group._id));
    }
  };
  
  const renderEmptyState = () => (
    <Box sx={{ textAlign: 'center', py: 5 }}>
      <Typography variant="h6" gutterBottom>
        No Forms Created Yet
      </Typography>
      <Typography variant="body1" color="textSecondary" paragraph>
        Create a form to start collecting student project applications
      </Typography>
      <Button
        variant="contained"
        color="primary"
        startIcon={<AddIcon />}
        onClick={() => setShowCreateDefaultDialog(true)}
        sx={{ mt: 2 }}
      >
        Create Default Student Form
      </Button>
    </Box>
  );
  
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Forms
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setShowCreateDefaultDialog(true)}
        >
          Create Default Form
        </Button>
      </Box>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} action={
          <Button 
            color="inherit" 
            size="small" 
            onClick={handleRetry}
            startIcon={<RefreshIcon />}
          >
            Retry
          </Button>
        }>
          {error}
        </Alert>
      )}
      
      {forms.length === 0 && !loading && renderEmptyState()}
      
      {forms.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="h6" gutterBottom>
            No forms found
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Create a default student application form to get started
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {forms.map((form) => (
            <Grid item xs={12} md={6} key={form._id}>
              <Card>
                <CardContent>
                  <Typography variant="h5" component="div">
                    {form.title}
                  </Typography>
                  <Typography color="text.secondary" gutterBottom>
                    {form.description}
                  </Typography>
                  <Box sx={{ mt: 2 }}>
                    <Chip 
                      label={`Status: ${form.status}`} 
                      color={form.status === 'active' ? 'success' : 'default'}
                      sx={{ mr: 1 }}
                    />
                    <Chip 
                      label={`Type: ${form.type}`} 
                      color="primary"
                      sx={{ mr: 1 }}
                    />
                    <Chip 
                      label={`Fields: ${form.fields?.length || 0}`} 
                      variant="outlined"
                    />
                  </Box>
                </CardContent>
                <Divider />
                <CardActions>
                  <Tooltip title="View Responses">
                    <IconButton 
                      color="primary"
                      onClick={() => handleViewResponses(form._id)}
                    >
                      <ViewListIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Edit Form">
                    <IconButton 
                      color="secondary"
                      onClick={() => navigate(`/forms/${form._id}/edit`)}
                    >
                      <EditIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Allocate Guides">
                    <IconButton 
                      color="success"
                      onClick={() => {
                        setAllocateFormId(form._id);
                        setShowAllocateDialog(true);
                      }}
                    >
                      <PersonAddIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete Form">
                    <IconButton 
                      color="error"
                      onClick={() => {
                        setDeleteFormId(form._id);
                        setShowDeleteDialog(true);
                      }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
      
      {/* Create Default Form Dialog */}
      <Dialog 
        open={showCreateDefaultDialog} 
        onClose={() => setShowCreateDefaultDialog(false)}
      >
        <DialogTitle>Create Default Student Application Form</DialogTitle>
        <DialogContent>
          <Typography variant="body1" paragraph>
            This will create a default Student Project Application form with the following fields:
          </Typography>
          
          <List dense>
            <ListItem>
              <ListItemIcon>
                <CheckCircleIcon color="primary" fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Project Name" />
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <CheckCircleIcon color="primary" fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Project Description" />
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <CheckCircleIcon color="primary" fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Preferred Domain (Web, Mobile, etc.)" />
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <CheckCircleIcon color="primary" fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Group Leader Information" />
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <CheckCircleIcon color="primary" fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Team Members (Multiple)" />
            </ListItem>
          </List>
          
          <FormControl fullWidth sx={{ mt: 3, mb: 2 }}>
            <InputLabel id="student-year-label">Target Student Year (Optional)</InputLabel>
            <Select
              labelId="student-year-label"
              value={studentYear}
              label="Target Student Year (Optional)"
              onChange={(e) => setStudentYear(e.target.value)}
            >
              <MenuItem value="">All Years</MenuItem>
              <MenuItem value="1">1st Year</MenuItem>
              <MenuItem value="2">2nd Year</MenuItem>
              <MenuItem value="3">3rd Year</MenuItem>
              <MenuItem value="4">4th Year</MenuItem>
            </Select>
            <FormHelperText>
              Student responses will be filtered based on the selected year. This will be used when allocating guides.
            </FormHelperText>
          </FormControl>
          
          <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
            You can edit the form after creation to add or remove fields.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowCreateDefaultDialog(false)} disabled={createDefaultLoading}>
            Cancel
          </Button>
          <Button 
            onClick={handleCreateDefaultForm} 
            color="primary" 
            variant="contained"
            disabled={createDefaultLoading}
            startIcon={createDefaultLoading ? <CircularProgress size={20} /> : null}
          >
            {createDefaultLoading ? 'Creating...' : 'Create Default Form'}
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Allocate Guides Dialog */}
      <Dialog 
        open={showAllocateDialog} 
        onClose={() => setShowAllocateDialog(false)}
      >
        <DialogTitle>Allocate or Remove Guides</DialogTitle>
        <DialogContent>
          <Typography gutterBottom sx={{ mb: 2 }}>
            Choose an action to perform:
          </Typography>
          
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
            <Button 
              variant="contained" 
              color="primary" 
              startIcon={<PersonAddIcon />}
              onClick={() => {
                // Proceed with the current dialog for allocation
              }}
              fullWidth
              sx={{ mr: 1 }}
            >
              Allocate Guides
            </Button>
            
            <Button 
              variant="contained" 
              color="error" 
              startIcon={<PersonRemoveIcon />}
              onClick={() => {
                setShowAllocateDialog(false);
                handleOpenRemoveGuidesDialog(allocateFormId);
              }}
              fullWidth
              sx={{ ml: 1 }}
            >
              Remove Guides
            </Button>
          </Box>
          
          <Divider sx={{ mb: 3 }} />
          
          <Typography variant="subtitle1" gutterBottom>
            Allocate Guides
          </Typography>
          
          <Alert severity="info" sx={{ mb: 2 }}>
            This will allocate guides to all groups, including those that previously had guides removed.
            Guides will be matched to groups based on domain expertise.
          </Alert>
          
          <Typography gutterBottom sx={{ mb: 2 }}>
            This will automatically create projects and groups based on student responses and allocate guides with matching domain expertise.
          </Typography>
          
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel id="department-label">Departments (Optional)</InputLabel>
            <Select
              labelId="department-label"
              multiple
              value={selectedDepartments}
              label="Departments (Optional)"
              onChange={(e) => setSelectedDepartments(e.target.value)}
              renderValue={(selected) => selected.join(', ')}
            >
              {departments.map((dept) => (
                <MenuItem key={dept} value={dept}>
                  <Checkbox checked={selectedDepartments.indexOf(dept) > -1} />
                  <ListItemText primary={dept} />
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Note: If you select departments, only guides from those departments will be considered for allocation.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setShowAllocateDialog(false)} 
            color="inherit"
          >
            Cancel
          </Button>
          <Button
            onClick={handleResetAllGuideAssignments}
            color="warning"
            disabled={allocateLoading}
            sx={{ mr: 1 }}
          >
            Reset All Assignments
          </Button>
          <Button 
            onClick={handleAllocateGuides} 
            color="primary"
            variant="contained"
            disabled={allocateLoading}
          >
            {allocateLoading ? <CircularProgress size={24} /> : 'Allocate Guides'}
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Allocation Results Dialog */}
      <Dialog 
        open={showResultsDialog} 
        onClose={() => setShowResultsDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Guide Allocation Results</DialogTitle>
        <DialogContent>
          {allocateResults && (
            <>
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Summary
                </Typography>
                <Typography>
                  Total Processed: {allocateResults.totalProcessed}
                </Typography>
                <Typography>
                  Successfully Allocated: {allocateResults.successCount}
                </Typography>
                <Typography>
                  Failed Allocations: {allocateResults.failedCount}
                </Typography>
              </Box>
              
              {allocateResults.results.success.length > 0 && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Successful Allocations
                  </Typography>
                  {allocateResults.results.success.map((result, index) => {
                    // Display only the actual data from the backend
                    return (
                      <Paper key={index} sx={{ p: 2, mb: 1 }}>
                        <Typography><strong>Students:</strong> {result.students}</Typography>
                        <Typography><strong>Project:</strong> {result.project}</Typography>
                        <Typography><strong>Group:</strong> {result.group}</Typography>
                        <Typography><strong>Guide:</strong> {result.guide}</Typography>
                      </Paper>
                    );
                  })}
                </Box>
              )}
              
              {allocateResults.results.failed.length > 0 && (
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Failed Allocations
                  </Typography>
                  {allocateResults.results.failed.map((result, index) => (
                    <Paper key={index} sx={{ p: 2, mb: 1 }}>
                      <Typography><strong>Student:</strong> {result.student}</Typography>
                      <Typography><strong>Reason:</strong> {result.reason}</Typography>
                    </Paper>
                  ))}
                </Box>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setShowResultsDialog(false)} 
            color="primary"
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Delete Form Confirmation Dialog */}
      <Dialog 
        open={showDeleteDialog} 
        onClose={() => setShowDeleteDialog(false)}
      >
        <DialogTitle>Delete Form</DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Are you sure you want to delete this form? This action cannot be undone.
          </Typography>
          <Typography variant="body2" color="error" sx={{ mt: 2 }}>
            Any responses collected with this form will also be deleted.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDeleteDialog(false)} disabled={deleteLoading}>
            Cancel
          </Button>
          <Button 
            onClick={handleDeleteForm} 
            color="error" 
            variant="contained"
            disabled={deleteLoading}
            startIcon={deleteLoading ? <CircularProgress size={20} /> : <DeleteIcon />}
          >
            {deleteLoading ? 'Deleting...' : 'Delete Form'}
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Add the Remove Guides Dialog */}
      <Dialog 
        open={showRemoveGuidesDialog} 
        onClose={() => setShowRemoveGuidesDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Remove Guides from Groups</DialogTitle>
        <DialogContent>
          {removeGuidesLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              <Typography gutterBottom sx={{ mb: 2 }}>
                Select which guides you want to remove:
              </Typography>
              
              <Box sx={{ mb: 2 }}>
                <Button
                  variant="contained"
                  color="error"
                  startIcon={<GroupRemoveIcon />}
                  onClick={() => {
                    setRemoveAllGuides(true);
                    // Clear out individual selections when "Remove All" is chosen
                    setSelectedGroups([]);
                  }}
                  sx={{ mr: 2, mb: 2 }}
                  disabled={groupsWithGuides.length === 0}
                >
                  Remove All Guides
                </Button>
                
                <Button
                  variant="outlined"
                  color="primary"
                  onClick={() => {
                    setRemoveAllGuides(false);
                    handleToggleSelectAll();
                  }}
                  sx={{ mb: 2 }}
                  disabled={groupsWithGuides.length === 0}
                >
                  {selectedGroups.length === groupsWithGuides.length 
                    ? 'Deselect All Groups' 
                    : 'Select All Groups'}
                </Button>
              </Box>
              
              {removeAllGuides ? (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  This will remove guides from all {groupsWithGuides.length} groups created from this form.
                </Alert>
              ) : (
                <>
                  <Typography variant="subtitle1" gutterBottom>
                    Select specific groups to remove guides from:
                  </Typography>
                  
                  {groupsWithGuides.length === 0 ? (
                    <Alert severity="info">
                      No groups with assigned guides found for this form.
                    </Alert>
                  ) : (
                    <List>
                      {groupsWithGuides.map((group) => (
                        <ListItem 
                          key={group._id}
                          button
                          onClick={() => handleSelectGroup(group._id)}
                          selected={selectedGroups.includes(group._id)}
                          secondaryAction={
                            <Checkbox
                              edge="end"
                              checked={selectedGroups.includes(group._id)}
                              onChange={() => handleSelectGroup(group._id)}
                            />
                          }
                        >
                          <ListItemText
                            primary={`Group: ${group.name}`}
                            secondary={`Guide: ${group.guide.name} | Students: ${group.students.length}`}
                          />
                        </ListItem>
                      ))}
                    </List>
                  )}
                </>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setShowRemoveGuidesDialog(false)} 
            color="inherit"
            disabled={removeGuidesLoading}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleRemoveGuides} 
            color="error"
            variant="contained"
            disabled={removeGuidesLoading || (!removeAllGuides && selectedGroups.length === 0)}
          >
            {removeGuidesLoading ? 
              <CircularProgress size={24} /> : 
              `Remove Guide${removeAllGuides || selectedGroups.length > 1 ? 's' : ''}`
            }
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Add Remove Results Dialog */}
      <Dialog 
        open={showRemoveResultsDialog} 
        onClose={() => setShowRemoveResultsDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Guide Removal Results</DialogTitle>
        <DialogContent>
          {removeResults && (
            <>
              <Typography variant="h6" gutterBottom>
                Summary
              </Typography>
              <Typography>
                Successfully removed guides from {removeResults.modifiedGroups.length} groups.
              </Typography>
              
              <Box sx={{ mt: 3 }}>
                <Typography variant="subtitle1" gutterBottom>
                  Modified Groups:
                </Typography>
                {removeResults.modifiedGroups.map((group, index) => (
                  <Paper key={index} sx={{ p: 2, mb: 1 }}>
                    <Typography><strong>Group:</strong> {group.groupName}</Typography>
                    <Typography><strong>Previous Guide:</strong> {group.previousGuide}</Typography>
                  </Paper>
                ))}
              </Box>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setShowRemoveResultsDialog(false)} 
            color="primary"
            variant="contained"
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default FormsPage; 