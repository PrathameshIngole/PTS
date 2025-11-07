import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Container,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  CircularProgress,
  Alert,
  Chip,
  IconButton,
  Tooltip,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  InputLabel,
  Select,
  MenuItem,
  FormControl,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Checkbox,
  FormControlLabel,
  ListItemSecondaryAction,
  Grid,
  Snackbar
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PersonIcon from '@mui/icons-material/Person';
import GroupIcon from '@mui/icons-material/Group';
import AssignmentIcon from '@mui/icons-material/Assignment';
import api from '../../services/api';

const GroupedFormResponses = () => {
  const { formId } = useParams();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  
  const [form, setForm] = useState(null);
  const [responses, setResponses] = useState([]);
  const [groupedResponses, setGroupedResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  // Add new state variables for guide allocation
  const [showAllocateDialog, setShowAllocateDialog] = useState(false);
  const [allocating, setAllocating] = useState(false);
  const [department, setDepartment] = useState('');
  const [departments, setDepartments] = useState([]);
  const [allocationResults, setAllocationResults] = useState(null);
  const [showResultsDialog, setShowResultsDialog] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });
  
  useEffect(() => {
    fetchFormAndResponses();
  }, [formId]);
  
  // Process responses to group by team
  useEffect(() => {
    if (responses.length > 0) {
      organizeResponsesByTeam();
    }
  }, [responses]);
  
  // Add this useEffect to fetch departments
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await api.get('/users/departments');
        setDepartments(response.data.data || []);
      } catch (err) {
        console.error('Error fetching departments:', err);
      }
    };
    
    fetchDepartments();
  }, []);
  
  const organizeResponsesByTeam = () => {
    try {
      // Group responses by project name to identify teams
      const projectGroups = {};
      
      // First pass - identify group leaders and potential teams
      responses.forEach(response => {
        const projectKey = response.projectName + '-' + response.preferredDomain;
        
        if (!projectGroups[projectKey]) {
          projectGroups[projectKey] = {
            leader: response.isGroupLeader ? response : null,
            members: []
          };
        }
        
        if (response.isGroupLeader) {
          projectGroups[projectKey].leader = response;
        } else {
          projectGroups[projectKey].members.push(response);
        }
      });
      
      // Second pass - ensure each group has a leader
      Object.keys(projectGroups).forEach(key => {
        if (!projectGroups[key].leader && projectGroups[key].members.length > 0) {
          // If no explicit leader, use the first submitted response as leader
          projectGroups[key].leader = projectGroups[key].members.shift();
        }
      });
      
      // Convert to array for rendering
      const groups = Object.values(projectGroups)
        .filter(group => group.leader)
        .map(group => ({
          leader: group.leader,
          teamMembers: group.members,
          // Try to extract team members from response data if available
          membersFromResponse: extractTeamMembersFromResponse(group.leader)
        }));
      
      setGroupedResponses(groups);
    } catch (error) {
      console.error('Error organizing responses:', error);
      // Fallback to showing all responses individually
      setGroupedResponses(
        responses.map(response => ({
          leader: response,
          teamMembers: [],
          membersFromResponse: []
        }))
      );
    }
  };
  
  const extractTeamMembersFromResponse = (response) => {
    if (!response || !response.responses) return [];
    
    try {
      // Look for teamMembers field in responses
      const teamMembersField = response.responses.find(
        r => r.fieldName === 'teamMembers'
      );
      
      if (teamMembersField && teamMembersField.value) {
        let value = teamMembersField.value;
        
        // Parse if it's a string
        if (typeof value === 'string') {
          try {
            value = JSON.parse(value);
          } catch (e) {
            console.error('Error parsing teamMembers:', e);
            return [];
          }
        }
        
        if (Array.isArray(value)) {
          return value;
        }
      }
    } catch (err) {
      console.error('Error extracting team members:', err);
    }
    
    return [];
  };
  
  const fetchFormAndResponses = async () => {
    try {
      setLoading(true);
      
      // Fetch form details
      const formResponse = await api.get(`/forms/${formId}`);
      setForm(formResponse.data.data);
      
      // Fetch form responses
      const responsesResponse = await api.get(`/forms/${formId}/responses`);
      setResponses(responsesResponse.data.data);
      
      setLoading(false);
    } catch (err) {
      console.error('Error fetching form data:', err);
      setError(err.response?.data?.error || 'Failed to fetch form data');
      setLoading(false);
    }
  };
  
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };
  
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };
  
  const handleOpenAllocateDialog = () => {
    setShowAllocateDialog(true);
  };
  
  const handleCloseAllocateDialog = () => {
    setShowAllocateDialog(false);
  };
  
  const handleDepartmentChange = (e) => {
    setDepartment(e.target.value);
  };
  
  const handleAllocateGuides = async () => {
    try {
      setAllocating(true);
      
      const response = await api.post(`/forms/${formId}/allocate`, {
        department: department || undefined
      });
      
      setAllocationResults(response.data.data);
      setAllocating(false);
      setShowAllocateDialog(false);
      setShowResultsDialog(true);
      
      // Refresh data after allocation
      fetchFormAndResponses();
      
      // Show success message
      setSnackbar({
        open: true,
        message: 'Guides allocated successfully!',
        severity: 'success'
      });
    } catch (err) {
      console.error('Error allocating guides:', err);
      setAllocating(false);
      setSnackbar({
        open: true,
        message: err.response?.data?.error || 'Failed to allocate guides',
        severity: 'error'
      });
    }
  };
  
  const handleCloseResultsDialog = () => {
    setShowResultsDialog(false);
    setAllocationResults(null);
  };
  
  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({
      ...prev,
      open: false
    }));
  };
  
  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'warning';
      case 'approved':
        return 'success';
      case 'rejected':
        return 'error';
      default:
        return 'default';
    }
  };
  
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  
  if (error) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/forms')}
        >
          Back to Forms
        </Button>
      </Container>
    );
  }
  
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Box>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate('/forms')}
            sx={{ mb: 2 }}
          >
            Back to Forms
          </Button>
          <Typography variant="h4" component="h1" gutterBottom>
            {form?.title} - Team Responses
          </Typography>
          <Typography color="text.secondary" gutterBottom>
            {form?.description}
          </Typography>
          <Box sx={{ mt: 1 }}>
            <Chip 
              label={`Status: ${form?.status}`} 
              color={form?.status === 'active' ? 'success' : 'default'}
              sx={{ mr: 1 }}
            />
            <Chip 
              label={`Teams: ${groupedResponses.length}`} 
              color="primary"
              sx={{ mr: 1 }}
            />
            <Chip 
              label={`Total Students: ${responses.length}`} 
              color="secondary"
            />
          </Box>
        </Box>
        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<PersonAddIcon />}
            onClick={handleOpenAllocateDialog}
            disabled={loading || !form}
            sx={{ mx: 1 }}
          >
            Auto-Allocate Guides to Groups
          </Button>
        </Box>
      </Box>
      
      <Divider sx={{ mb: 3 }} />
      
      {groupedResponses.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="h6" gutterBottom>
            No responses yet
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Once students submit responses to this form, they will appear here.
          </Typography>
        </Paper>
      ) : (
        <Paper sx={{ width: '100%', mb: 2 }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Group Leader/Team</TableCell>
                  <TableCell>Project</TableCell>
                  <TableCell>Domain</TableCell>
                  <TableCell>Submission Date</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Group Assigned</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {groupedResponses
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((group, index) => (
                    <React.Fragment key={group.leader._id || index}>
                      <TableRow 
                        sx={{
                          '& > *': { borderBottom: 'unset' },
                          backgroundColor: '#f9f9ff'
                        }}
                      >
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <PersonIcon color="primary" sx={{ mr: 1 }} />
                            <Box>
                              <Typography variant="subtitle2">
                                {group.leader.studentName}
                                <Chip 
                                  label="Group Leader" 
                                  size="small" 
                                  color="primary" 
                                  sx={{ ml: 1, height: 20 }}
                                />
                              </Typography>
                              {group.leader.student && (
                                <Typography variant="caption" display="block">
                                  {group.leader.student.email}
                                </Typography>
                              )}
                              <Chip 
                                label={`${(group.teamMembers.length || 0) + 1} team members`} 
                                size="small" 
                                variant="outlined"
                                icon={<GroupIcon fontSize="small" />}
                                sx={{ mt: 0.5 }}
                              />
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <AssignmentIcon color="secondary" sx={{ mr: 1 }} />
                            <Typography variant="body2">
                              {group.leader.projectName}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>{group.leader.preferredDomain}</TableCell>
                        <TableCell>
                          {new Date(group.leader.submittedAt).toLocaleDateString()} 
                          <Typography variant="caption" display="block">
                            {new Date(group.leader.submittedAt).toLocaleTimeString()}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={group.leader.status} 
                            color={getStatusColor(group.leader.status)}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          {group.leader.groupAssigned ? (
                            <Chip label="Yes" color="success" size="small" />
                          ) : (
                            <Chip label="No" color="default" size="small" />
                          )}
                        </TableCell>
                        <TableCell>
                          <Tooltip title="View Details">
                            <IconButton
                              size="small"
                              onClick={() => navigate(`/forms/${formId}/responses/${group.leader._id}`)}
                            >
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                      {/* Team Members Section */}
                      {(group.teamMembers.length > 0 || group.membersFromResponse.length > 0) && (
                        <TableRow>
                          <TableCell colSpan={7} sx={{ py: 0 }}>
                            <Accordion 
                              disableGutters 
                              elevation={0}
                              sx={{
                                backgroundColor: '#f5f5f5',
                                '&:before': { display: 'none' }
                              }}
                            >
                              <AccordionSummary
                                expandIcon={<ExpandMoreIcon />}
                                sx={{ px: 2, py: 0 }}
                              >
                                <Typography variant="body2">Team Members</Typography>
                              </AccordionSummary>
                              <AccordionDetails sx={{ px: 2, py: 1 }}>
                                <List dense>
                                  {/* Show team members from responses */}
                                  {group.teamMembers.map((member, midx) => (
                                    <ListItem 
                                      key={member._id || `member-${midx}`}
                                      secondaryAction={
                                        <Chip 
                                          label="Registered Member" 
                                          size="small" 
                                          color="success" 
                                        />
                                      }
                                    >
                                      <ListItemIcon>
                                        <PersonIcon />
                                      </ListItemIcon>
                                      <ListItemText
                                        primary={member.studentName}
                                        secondary={member.student?.email || 'Email not available'}
                                      />
                                    </ListItem>
                                  ))}
                                  
                                  {/* Show team members from form data */}
                                  {group.membersFromResponse.map((member, idx) => {
                                    // Skip if already in the registered members
                                    const isAlreadyRegistered = group.teamMembers.some(
                                      existingMember => 
                                        existingMember.student?.email === member.email ||
                                        existingMember.studentName === member.name
                                    );
                                    
                                    if (isAlreadyRegistered) {
                                      return null;
                                    }
                                    
                                    return (
                                      <ListItem 
                                        key={`form-member-${idx}`}
                                        secondaryAction={
                                          <Chip 
                                            label="Listed in Form" 
                                            size="small" 
                                            color="info" 
                                          />
                                        }
                                      >
                                        <ListItemIcon>
                                          <PersonIcon />
                                        </ListItemIcon>
                                        <ListItemText
                                          primary={member.name}
                                          secondary={member.email || 'Email not available'}
                                        />
                                      </ListItem>
                                    );
                                  })}
                                </List>
                              </AccordionDetails>
                            </Accordion>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={groupedResponses.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>
      )}
      
      {/* Guide Allocation Dialog */}
      <Dialog open={showAllocateDialog} onClose={handleCloseAllocateDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Allocate Guides to Student Groups</DialogTitle>
        <DialogContent>
          <Typography variant="body1" paragraph>
            This will automatically assign guides to student groups based on their preferred domains.
          </Typography>
          
          <Typography variant="body2" color="textSecondary" paragraph>
            Guides will be assigned based on the following criteria:
            <ul>
              <li>Priority will be given to submissions received earlier</li>
              <li>Guide specialization matching student preferred domain</li>
              <li>Maximum 4 groups per guide</li>
            </ul>
          </Typography>
          
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel id="department-label">Filter Guides by Department (Optional)</InputLabel>
            <Select
              labelId="department-label"
              value={department}
              onChange={handleDepartmentChange}
              label="Filter Guides by Department (Optional)"
            >
              <MenuItem value="">All Departments</MenuItem>
              {departments.map((dept, index) => (
                <MenuItem key={index} value={dept}>
                  {dept}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAllocateDialog} disabled={allocating}>
            Cancel
          </Button>
          <Button 
            onClick={handleAllocateGuides} 
            color="primary" 
            variant="contained"
            disabled={allocating}
            startIcon={allocating ? <CircularProgress size={20} /> : null}
          >
            {allocating ? 'Processing...' : 'Allocate Guides'}
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Allocation Results Dialog */}
      <Dialog 
        open={showResultsDialog} 
        onClose={handleCloseResultsDialog} 
        maxWidth="md" 
        fullWidth
      >
        <DialogTitle>Guide Allocation Results</DialogTitle>
        <DialogContent>
          {allocationResults && (
            <Box>
              <Typography variant="h6" gutterBottom>
                Summary
              </Typography>
              <Box sx={{ mb: 3, p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={4}>
                    <Typography variant="body2" color="textSecondary">
                      Total Processed:
                    </Typography>
                    <Typography variant="h6">
                      {allocationResults.totalProcessed}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Typography variant="body2" color="textSecondary">
                      Successfully Allocated:
                    </Typography>
                    <Typography variant="h6" color="success.main">
                      {allocationResults.successCount}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Typography variant="body2" color="textSecondary">
                      Failed Allocations:
                    </Typography>
                    <Typography variant="h6" color="error.main">
                      {allocationResults.failedCount}
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
              
              <Typography variant="h6" gutterBottom>
                Guide Assignments
              </Typography>
              {allocationResults.guideAssignments && 
                allocationResults.guideAssignments.length > 0 ? (
                <List>
                  {allocationResults.guideAssignments.map((guide, index) => (
                    <ListItem 
                      key={index} 
                      divider 
                      sx={{ flexDirection: 'column', alignItems: 'flex-start' }}
                    >
                      <Box sx={{ width: '100%', display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="subtitle1" component="div">
                          {guide.guide}
                        </Typography>
                        <Chip 
                          label={`${guide.assignedCount} groups`} 
                          color={guide.assignedCount >= 4 ? 'error' : 'primary'}
                          size="small"
                        />
                      </Box>
                      <Typography variant="caption" color="textSecondary">
                        {guide.email}
                      </Typography>
                      
                      <List dense sx={{ width: '100%' }}>
                        {guide.groups.map((group, groupIdx) => (
                          <ListItem key={groupIdx}>
                            <ListItemIcon>
                              <GroupIcon fontSize="small" />
                            </ListItemIcon>
                            <ListItemText 
                              primary={group.group}
                              secondary={group.project}
                            />
                          </ListItem>
                        ))}
                      </List>
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Alert severity="info">No guides have been assigned any groups.</Alert>
              )}
              
              {allocationResults.failedCount > 0 && (
                <>
                  <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
                    Failed Allocations
                  </Typography>
                  <Alert severity="warning" sx={{ mb: 2 }}>
                    The following students could not be allocated to guides:
                  </Alert>
                  <List>
                    {allocationResults.results.failed.map((failure, index) => (
                      <ListItem key={index} divider>
                        <ListItemText 
                          primary={failure.student}
                          secondary={`Domain: ${failure.domain || 'Not specified'} - Reason: ${failure.reason}`}
                        />
                      </ListItem>
                    ))}
                  </List>
                </>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseResultsDialog} color="primary">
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
        <Alert severity={snackbar.severity} onClose={handleCloseSnackbar}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default GroupedFormResponses; 