import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Chip,
  CircularProgress,
  Paper,
  InputBase,
  IconButton,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TableCell,
  Table,
  TableBody,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Alert,
  Tooltip,
  Grid,
  Card,
  CardContent,
  CardActions,
  FormControlLabel,
  Checkbox,
  List,
  ListItem,
  ListItemText,
  ListItemIcon
} from '@mui/material';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import { Link, useNavigate } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import DescriptionIcon from '@mui/icons-material/Description';
import VerifiedIcon from '@mui/icons-material/Verified';
import PendingIcon from '@mui/icons-material/Pending';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CloseIcon from '@mui/icons-material/Close';
import GetAppIcon from '@mui/icons-material/GetApp';
import api from '../../services/api';
import { getFileUrl } from '../../services/api';
import FileAttachmentList from '../../components/FileAttachmentList';

const statusColors = {
  pending: 'warning',
  submitted: 'info',
  approved: 'success',
  changes_requested: 'error',
  resubmitted: 'info'
};

const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString();
};

const Submissions = () => {
  const user = useSelector(selectCurrentUser);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submissions, setSubmissions] = useState([]);
  const [filteredSubmissions, setFilteredSubmissions] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    project: '',
    requireGuideVerification: false,
    requireCoordinatorVerification: false
  });
  const [projects, setProjects] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [submissionToDelete, setSubmissionToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [attachmentsDialogOpen, setAttachmentsDialogOpen] = useState(false);
  const [currentAttachments, setCurrentAttachments] = useState([]);
  const [attachmentSource, setAttachmentSource] = useState('');

  useEffect(() => {
    const fetchSubmissions = async () => {
      setLoading(true);
      try {
        const response = await api.get('/submissions');
        setSubmissions(response.data.data);
        setFilteredSubmissions(response.data.data);
        
        // Extract unique projects for filter dropdown
        const projectIds = [...new Set(response.data.data.map(submission => 
          submission.project?._id
        ).filter(Boolean))];
        
        if (projectIds.length > 0) {
          const projectsResponse = await api.get('/projects');
          const filteredProjects = projectsResponse.data.data.filter(
            project => projectIds.includes(project._id)
          );
          setProjects(filteredProjects);
        }

        // For guides, fetch pending verifications
        if (user && user.role === 'guide') {
          const fetchPendingVerifications = async () => {
            try {
              const response = await api.get('/submissions/pending-verification');
              setPendingVerifications(response.data.data || []);
            } catch (error) {
              console.error('Error fetching pending verifications:', error);
            }
          };
          
          fetchPendingVerifications();
        }
      } catch (error) {
        console.error('Error fetching submissions:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSubmissions();
  }, [user]);

  useEffect(() => {
    let result = [...submissions];
    
    // Apply search filter
    if (searchTerm) {
      result = result.filter(
        submission => 
          submission.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          submission.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          submission.submittedBy?.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Apply status filter
    if (filters.status) {
      result = result.filter(submission => submission.status === filters.status);
    }
    
    // Apply project filter
    if (filters.project) {
      result = result.filter(submission => submission.project?._id === filters.project);
    }
    
    // Add guide verification filter
    if (filters.requireGuideVerification) {
      result = result.filter(submission => submission.requireGuideVerification);
    }
    
    // Add coordinator verification filter
    if (filters.requireCoordinatorVerification) {
      result = result.filter(submission => submission.requireGuideVerification && submission.coordinatorVerification);
    }
    
    setFilteredSubmissions(result);
  }, [searchTerm, filters, submissions]);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value
    });
  };

  const handleVerificationFilterChange = (event) => {
    setFilters(prev => ({
      ...prev,
      [event.target.name]: event.target.checked
    }));
  };

  const clearFilters = () => {
    setFilters({
      status: '',
      project: '',
      requireGuideVerification: false,
      requireCoordinatorVerification: false
    });
    setSearchTerm('');
  };

  const handleCreateSubmission = () => {
    navigate('/submissions/create');
  };

  const handleDeleteSubmission = (submissionId) => {
    setSubmissionToDelete(submissionId);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!submissionToDelete) return;
    
    setIsDeleting(true);
    try {
      await api.delete(`/submissions/${submissionToDelete}`);
      
      // Remove from state
      setSubmissions(submissions.filter(s => s._id !== submissionToDelete));
      setFilteredSubmissions(filteredSubmissions.filter(s => s._id !== submissionToDelete));
      
      // Show success message if needed
      // setSuccessMessage('Submission deleted successfully');
    } catch (error) {
      console.error('Error deleting submission:', error);
      setError('Failed to delete submission: ' + (error.response?.data?.message || error.message));
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
      setSubmissionToDelete(null);
    }
  };

  // Helper function that uses the current user
  const isOwner = (submission) => {
    if (!user || !submission || !submission.submittedBy) return false;
    return submission.submittedBy._id === user._id;
  };

  // Helper function to check if verification has attachments
  const hasVerificationAttachments = (submission) => {
    const hasGuideAttachments = submission.guideVerification?.attachments && 
                               submission.guideVerification.attachments.length > 0;
    
    const hasCoordinatorAttachments = submission.coordinatorVerification?.attachments && 
                                     submission.coordinatorVerification.attachments.length > 0;
    
    return hasGuideAttachments || hasCoordinatorAttachments;
  };

  // Update the handleViewAttachments function
  const handleViewAttachments = (submission) => {
    let attachments = [];
    let source = '';
    
    if (submission.guideVerification?.attachments && submission.guideVerification.attachments.length > 0) {
      attachments = [...attachments, ...submission.guideVerification.attachments];
      source = source ? `${source} and Guide` : 'Guide';
    }
    
    if (submission.coordinatorVerification?.attachments && submission.coordinatorVerification.attachments.length > 0) {
      attachments = [...attachments, ...submission.coordinatorVerification.attachments];
      source = source ? `${source} and Coordinator` : 'Coordinator';
    }
    
    if (attachments.length === 0) {
      alert('No attachments available');
      return;
    }
    
    // Store direct URLs in attachments for fallback access
    const enhancedAttachments = attachments.map(attachment => {
      const fileUrl = getFileUrl(attachment);
      return {
        ...attachment,
        _directUrl: fileUrl
      };
    });
    
    setCurrentAttachments(enhancedAttachments);
    setAttachmentSource(source);
    setAttachmentsDialogOpen(true);
  };

  // Handle opening a file
  const handleFileOpen = (file) => {
    const fileUrl = file.url || `/api/uploads/${file.path?.split('/').pop()}`;
    window.open(fileUrl, '_blank');
  };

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
        <Typography variant="h4">Submissions</Typography>
        <Box>
          {(user?.role === 'coordinator' || user?.role === 'guide') && (
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={handleCreateSubmission}
            sx={{ mr: 2 }}
          >
            New Submission
            </Button>
          )}
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: showFilters ? 2 : 0 }}>
          <IconButton sx={{ p: '10px' }} aria-label="search">
            <SearchIcon />
          </IconButton>
          <InputBase
            sx={{ ml: 1, flex: 1 }}
            placeholder="Search submissions..."
            value={searchTerm}
            onChange={handleSearchChange}
          />
          <Divider sx={{ height: 28, m: 0.5 }} orientation="vertical" />
          <Tooltip title="Toggle Filters">
            <IconButton 
              color="primary" 
              sx={{ p: '10px' }} 
              aria-label="filters"
              onClick={() => setShowFilters(!showFilters)}
            >
              <FilterListIcon />
            </IconButton>
          </Tooltip>
        </Box>

        {showFilters && (
          <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            <FormControl variant="outlined" size="small" sx={{ minWidth: 150 }}>
              <InputLabel id="status-filter-label">Status</InputLabel>
              <Select
                labelId="status-filter-label"
                name="status"
                value={filters.status}
                onChange={handleFilterChange}
                label="Status"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="submitted">Submitted</MenuItem>
                <MenuItem value="approved">Approved</MenuItem>
                <MenuItem value="changes_requested">Changes Requested</MenuItem>
                <MenuItem value="resubmitted">Resubmitted</MenuItem>
              </Select>
            </FormControl>

            <FormControl variant="outlined" size="small" sx={{ minWidth: 200 }}>
              <InputLabel id="project-filter-label">Project</InputLabel>
              <Select
                labelId="project-filter-label"
                name="project"
                value={filters.project}
                onChange={handleFilterChange}
                label="Project"
              >
                <MenuItem value="">All</MenuItem>
                {projects.map(project => (
                  <MenuItem key={project._id} value={project._id}>
                    {project.title}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControlLabel
              control={
                <Checkbox
                  checked={filters.requireGuideVerification}
                  onChange={handleVerificationFilterChange}
                  name="requireGuideVerification"
                />
              }
              label="Requires Guide Verification"
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={filters.requireCoordinatorVerification}
                  onChange={handleVerificationFilterChange}
                  name="requireCoordinatorVerification"
                />
              }
              label="Has Coordinator Verification (after Guide)"
            />

            <Button
              size="small"
              variant="outlined"
              onClick={clearFilters}
            >
              Clear Filters
            </Button>
          </Box>
        )}
      </Paper>

      {filteredSubmissions.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 5 }}>
          <DescriptionIcon color="disabled" sx={{ fontSize: 60 }} />
          <Typography variant="h6" color="textSecondary" sx={{ mt: 2 }}>
            No submissions found
          </Typography>
          {(user?.role === 'coordinator' || user?.role === 'guide') && (
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={handleCreateSubmission}
            sx={{ mt: 2 }}
          >
            New Submission
          </Button>
          )}
        </Box>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell align="center">Title</TableCell>
                <TableCell align="center">Project</TableCell>
                <TableCell align="center">Group</TableCell>
                <TableCell align="center">Status</TableCell>
                <TableCell align="center">Deadline</TableCell>
                <TableCell align="center">Submitted By</TableCell>
                <TableCell align="center">Submission Date</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredSubmissions.map((submission) => (
                <TableRow key={submission._id}>
                  <TableCell align="center">{submission.title}</TableCell>
                  <TableCell align="center">{submission.project?.title || 'N/A'}</TableCell>
                  <TableCell align="center">{submission.group?.name || 'N/A'}</TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'center' }}>
                    <Chip
                      label={submission.status}
                      color={statusColors[submission.status] || 'default'}
                      size="small"
                    />
                      {submission.requireGuideVerification && (
                        <Chip 
                          icon={
                            submission.guideVerification?.status === 'approved' ? (
                              <VerifiedIcon fontSize="small" />
                            ) : (
                              <PendingIcon fontSize="small" />
                            )
                          }
                          label={
                            submission.guideVerification?.status === 'approved' 
                              ? 'Guide Verified' 
                              : submission.guideVerification?.status === 'rejected'
                                ? 'Guide Rejected'
                                : 'Pending Guide Verification'
                          }
                          color={
                            submission.guideVerification?.status === 'approved' 
                              ? 'success' 
                              : submission.guideVerification?.status === 'rejected'
                                ? 'error'
                                : 'warning'
                          }
                          size="small"
                        />
                      )}
                      {/* Coordinator Verification Status */}
                      {submission.requireGuideVerification && submission.coordinatorVerification && (
                        <Chip 
                          icon={
                            submission.coordinatorVerification?.status === 'approved' ? (
                              <VerifiedIcon fontSize="small" />
                            ) : (
                              <PendingIcon fontSize="small" />
                            )
                          }
                          label={
                            submission.coordinatorVerification?.status === 'approved' 
                              ? 'Coordinator Verified' 
                              : submission.coordinatorVerification?.status === 'rejected'
                                ? 'Coordinator Rejected'
                                : 'Pending Coordinator Verification'
                          }
                          color={
                            submission.coordinatorVerification?.status === 'approved' 
                              ? 'success' 
                              : submission.coordinatorVerification?.status === 'rejected'
                                ? 'error'
                                : 'warning'
                          }
                          size="small"
                          sx={{ mt: 0.5 }}
                        />
                      )}
                    </Box>
                  </TableCell>
                  <TableCell align="center">
                    {submission.deadline ? (
                      <Tooltip title={new Date(submission.deadline).toLocaleString()}>
                        <Typography variant="body2">
                          {new Date(submission.deadline).toLocaleDateString()}
                        </Typography>
                      </Tooltip>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Not set
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="center">
                    {/* Show student response submitter if available, otherwise show original submitter */}
                    {submission.studentResponse?.submittedBy?.name || submission.submittedBy?.name || 'Unknown'}
                  </TableCell>
                  <TableCell align="center">{formatDate(submission.createdAt)}</TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                    {/* Show review button for guides and coordinators */}
                    {(user.role === 'guide' || user.role === 'coordinator') && (
                      <Button
                        variant="contained"
                        component={Link}
                        to={`/submissions/${submission._id}/review`}
                        size="small"
                        color="primary"
                          sx={{ height: '32px', minWidth: '100px' }}
                      >
                        Review
                      </Button>
                    )}
                    
                    {/* Show response button for students */}
                    {user.role === 'student' && (
                        <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button
                        variant="contained"
                        component={Link}
                        to={`/submissions/${submission._id}/response`}
                        size="small"
                            color="primary"
                            sx={{ height: '32px', minWidth: '100px' }}
                      >
                        Respond
                      </Button>
                          
                          {/* Show View Attachments button for students if attachments exist */}
                          {hasVerificationAttachments(submission) && (
                            <Button
                              variant="outlined"
                              size="small"
                              color="info"
                              startIcon={<VisibilityIcon />}
                              onClick={() => handleViewAttachments(submission)}
                              sx={{ height: '32px', minWidth: '120px' }}
                            >
                              View Files
                            </Button>
                          )}
                        </Box>
                    )}
                    
                    {(user.role === 'coordinator' || isOwner(submission)) && (
                      <Button
                        variant="outlined"
                        color="error"
                        size="small"
                        onClick={() => handleDeleteSubmission(submission._id)}
                          sx={{ height: '32px', minWidth: '80px' }}
                      >
                        Delete
                      </Button>
                    )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <DialogTitle>Confirm Deletion</DialogTitle>
        <DialogContent>
          Are you sure you want to delete this submission? This action cannot be undone.
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setDeleteDialogOpen(false)} 
            color="primary"
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button 
            onClick={confirmDelete} 
            color="error" 
            variant="contained"
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog for viewing attachments */}
      <Dialog
        open={attachmentsDialogOpen}
        onClose={() => setAttachmentsDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Verification Attachments
          <IconButton size="small" onClick={() => setAttachmentsDialogOpen(false)}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {currentAttachments.length > 0 ? (
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                {attachmentSource ? `Attached by: ${attachmentSource}` : 'Attachments'}
              </Typography>
              
              {/* Option 1: Use FileAttachmentList component (preferred) */}
              <FileAttachmentList attachments={currentAttachments} />
              
              {/* Option 2: Direct download links as fallback */}
              <Box sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Alternative Download Links:
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {currentAttachments.map((file, index) => (
                    <Button
                      key={index}
                      variant="outlined"
                      size="small"
                      component="a"
                      href={file._directUrl || getFileUrl(file)}
                      target="_blank"
                      rel="noopener noreferrer"
                      startIcon={<GetAppIcon />}
                      sx={{ height: '32px', fontSize: '0.75rem', maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    >
                      {file.originalname || `File ${index + 1}`}
                    </Button>
                  ))}
                </Box>
              </Box>
            </Box>
          ) : (
            <Typography>No attachments available</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setAttachmentsDialogOpen(false)}
            size="small"
            sx={{ height: '32px' }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {user && user.role === 'guide' && pendingVerifications.length > 0 && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Submissions Requiring Your Verification
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            These submissions need your verification before they can be reviewed by the coordinator.
          </Typography>
          
          <Grid container spacing={2}>
            {pendingVerifications.map(submission => (
              <Grid item xs={12} md={6} lg={4} key={submission._id}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" component="div" gutterBottom>
                      {submission.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {submission.project?.title} | {submission.group?.name}
                    </Typography>
                    <Box sx={{ mt: 2 }}>
                      <Chip 
                        icon={<PendingIcon />} 
                        label="Needs Verification" 
                        color="warning" 
                        size="small" 
                      />
                    </Box>
                  </CardContent>
                  <CardActions>
                    <Button 
                      size="small" 
                      color="primary"
                      onClick={() => navigate(`/submissions/${submission._id}/review`)}
                      sx={{ height: '32px', minWidth: '80px' }}
                    >
                      Verify Now
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Paper>
      )}
    </Box>
  );
};

export default Submissions; 