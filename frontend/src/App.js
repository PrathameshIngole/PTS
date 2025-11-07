import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams, useNavigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser, selectIsAuthenticated, refresh, setCredentials } from './redux/slices/authSlice';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { setAuthToken } from './services/api';
import './App.css';
import { Box, CircularProgress, Typography, Alert, Button, Paper, Grid, List, ListItem, ListItemIcon, ListItemText, Chip, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions } from '@mui/material';
import { AttachFile as AttachFileIcon } from '@mui/icons-material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { Delete as DeleteIcon } from '@mui/icons-material';
import api from './services/api';
import jwt_decode from 'jwt-decode';
import GuideSubmissionView from './pages/Submissions/GuideSubmissionView';
import GuideVerificationView from './pages/Submissions/GuideVerificationView';
import FileAccessPage from './pages/Debug/FileAccessPage';
import FileAttachmentList from './components/FileAttachmentList';
import VerifiedIcon from '@mui/icons-material/Verified';
import PendingIcon from '@mui/icons-material/Pending';

// Layout
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/routing/ProtectedRoute';
import MainLayout from './components/layout/MainLayout';

// Auth Pages
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import ForgotPassword from './pages/Auth/ForgotPassword';
import ResetPassword from './pages/Auth/ResetPassword';

// Main Pages
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';
import UnauthorizedPage from './pages/UnauthorizedPage';
import Profile from './pages/Profile';
import Settings from './pages/Settings';

// Project Pages
import Projects from './pages/Projects';
import ProjectDetail from './pages/Projects/ProjectDetail';
import ProjectForm from './pages/Projects/ProjectForm';

// Group Pages
import Groups from './pages/Groups';
import GroupDetail from './pages/Groups/GroupDetail';
import GroupForm from './pages/Groups/GroupForm';
import BroadcastPage from './pages/Groups/BroadcastPage';

// Users Pages
import Guides from './pages/Users/Guides';
import Students from './pages/Users/Students';

// Submission Pages
import Submissions from './pages/Submissions';
import SubmissionForm from './pages/Submissions/SubmissionForm';
import StudentSubmissionResponse from './pages/Submissions/StudentSubmissionResponse';
import SubmissionFormSimple from './pages/Submissions/SubmissionFormSimple';

// Forum Pages
import NewForum from './pages/NewForum';
import NewForumPost from './pages/NewForum/ForumPost';

// Admin Pages
import AdminDashboard from './pages/Admin/Dashboard';
import CoordinatorsList from './pages/Admin/CoordinatorsList';
import CreateCoordinator from './pages/Admin/CreateCoordinator';

// Reports Pages
import Reports from './pages/Reports';

// Form Pages
import FormsPage from './pages/Forms';
import FormResponses from './pages/Forms/FormResponses';
import StudentForm from './pages/Forms/StudentForm';
import StudentForms from './pages/Forms/StudentForms';
import GroupedFormResponses from './pages/Forms/GroupedFormResponses';
import FormResponseDetail from './pages/Forms/FormResponseDetail';

// Add this constant
const statusColors = {
  pending: 'warning',
  approved: 'success',
  changes_requested: 'error',
  resubmitted: 'info'
};

const SubmissionDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const loading = useSelector(state => state.auth.loading);
  const [submission, setSubmission] = useState(null);
  const [submissionLoading, setSubmissionLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const dispatch = useDispatch();
  
  // Add emergency fallback for user ID
  useEffect(() => {
    // If we have an authenticated user without an ID, and we've already tried refresh
    if (isAuthenticated && user && !user._id && window.authRefreshAttempted) {
      console.log('Emergency fallback: Trying to extract user ID from token');
      try {
        // Import jwt-decode within useEffect to avoid issues
        import('jwt-decode').then(module => {
          const jwt_decode = module.default;
          const token = localStorage.getItem('token');
          
          if (token) {
            const decodedToken = jwt_decode(token);
            console.log('Token payload:', decodedToken);
            
            // Check if token contains user ID in any common field
            const tokenUserId = decodedToken.id || decodedToken._id || decodedToken.userId || decodedToken.sub;
            
            if (tokenUserId) {
              console.log(`Found user ID in token: ${tokenUserId}`);
              
              // Create complete user object with ID from token
              const updatedUser = {
                ...user,
                _id: tokenUserId
              };
              
              // Update the Redux store with complete user data
              dispatch(setCredentials({ 
                user: updatedUser, 
                token 
              }));
              
              console.log('User data patched with ID from token');
            } else {
              console.error('No user ID found in token');
            }
          }
        });
      } catch (err) {
        console.error('Failed to decode token for emergency ID retrieval:', err);
      }
    }
  }, [user, isAuthenticated, dispatch]);
  
  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      console.log('Not authenticated, redirecting to login');
      navigate('/login');
    }
  }, [isAuthenticated, loading, navigate]);
  
  // Check for incomplete user data immediately and set an error if needed
  useEffect(() => {
    // If we tried to refresh auth and still don't have user ID, show error
    if (window.authRefreshAttempted && user && !user._id) {
      console.error('User data is incomplete after auth refresh attempt');
      setError('Authentication error: User data is incomplete. Please try logging out and back in.');
      setSubmissionLoading(false);
    }
  }, [user]);
  
  // Manual retry function
  const handleRetry = () => {
    console.log('Manual retry initiated');
    setSubmissionLoading(true);
    setError('');
    setRetryCount(prev => prev + 1);
  };
  
  // Add this useEffect to refresh user data if needed
  useEffect(() => {
    // If user object exists but ID is undefined, try to refresh the authentication
    if (user && !user._id) {
      // Static flag to prevent multiple refresh attempts for the same session
      if (!window.authRefreshAttempted) {
        console.log('User object exists but ID is missing, attempting to refresh authentication');
        window.authRefreshAttempted = true;
        dispatch(refresh()).catch(err => {
          console.error('Auth refresh failed:', err);
          setSubmissionLoading(false);
        });
      } else {
        console.log('Auth refresh already attempted, preventing infinite loop');
        setSubmissionLoading(false);
      }
    }
  }, [user, dispatch]);
  
  // Add timeout to prevent infinite loading
  useEffect(() => {
    let timeoutId;
    
    if (submissionLoading) {
      timeoutId = setTimeout(() => {
        console.warn('Loading timeout reached - preventing infinite spinner');
        setSubmissionLoading(false);
        setError('Loading timed out. Please try refreshing the page or click "Retry" below.');
      }, 15000); // 15 seconds timeout
    }
    
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [submissionLoading]);
  
  // Check if user can delete this submission
  const canDelete = () => {
    if (!user || !submission) return false;
    
    // Ensure we have the user ID as a string
    const userIdStr = user._id ? String(user._id) : '';
    
    // Get the submitter ID as a string
    const submitterIdStr = submission.submittedBy ? 
      (typeof submission.submittedBy === 'object' ? 
        String(submission.submittedBy._id) : 
        String(submission.submittedBy)) : 
      '';
    
    // Get the guide ID as a string
    let guideIdStr = '';
    if (submission.group && submission.group.guide) {
      if (typeof submission.group.guide === 'object') {
        guideIdStr = String(submission.group.guide._id);
      } else {
        guideIdStr = String(submission.group.guide);
      }
    }
    
    // Calculate permission flags
    const isSubmitter = submitterIdStr && userIdStr && submitterIdStr === userIdStr;
    const isCoordinator = user.role === 'coordinator';
    const isGuide = user.role === 'guide';
    const isGuideOfGroup = isGuide && guideIdStr && userIdStr && guideIdStr === userIdStr;
    
    // Debug permissions
    console.log('Checking delete permissions:', {
      userRole: user.role,
      userId: user._id,
      userIdStr: userIdStr,
      submittedById: submission.submittedBy?._id,
      submittedByIdStr: submitterIdStr,
      guideId: submission.group?.guide?._id || submission.group?.guide || 'No guide',
      guideIdStr: guideIdStr,
      isSubmitter,
      isCoordinator,
      isGuide,
      isGuideOfGroup
    });
    
    // Allow delete for:
    // 1. The original submitter
    // 2. A coordinator
    // 3. The guide assigned to the submission's group
    return isSubmitter || isCoordinator || isGuideOfGroup;
  };
  
  useEffect(() => {
    const fetchSubmission = async () => {
      setSubmissionLoading(true);
      console.log('Starting to fetch submission data for ID:', id, 'Retry count:', retryCount);
      
      // Set a hard timeout to prevent infinite loading
      const hardTimeoutId = setTimeout(() => {
        console.error('Hard timeout reached for submission fetch');
        setSubmissionLoading(false);
        setError('Request timeout: The server is taking too long to respond. Please try again later.');
      }, 20000); // 20 seconds absolute maximum
      
      try {
        // Make sure the token is set before making the request
        const token = localStorage.getItem('token');
        if (token) {
          setAuthToken(token);
        }
        
        // First try with /api prefix
        try {
          console.log('Attempting fetch with /api prefix...');
          const response = await api.get(`/api/submissions/${id}`);
          console.log('Submission data received with /api prefix:', response.data);
          
          // Validate response structure
          if (!response.data || !response.data.data) {
            console.error('Invalid API response structure:', response.data);
            throw new Error('Invalid API response structure');
          }
          
          // Ensure required properties exist and extract guide ID for comparison
          const submissionData = response.data.data;
          
          // Validate critical submission data
          if (!submissionData._id) {
            console.error('Submission data missing ID:', submissionData);
            throw new Error('Submission data is incomplete');
          }
          
          // Add debug information for group and guide
          if (submissionData.group) {
            console.log('Group data:', submissionData.group);
            if (submissionData.group.guide) {
              console.log('Guide data:', {
                id: submissionData.group.guide._id || submissionData.group.guide,
                guideName: submissionData.group.guide.name || 'Unknown'
              });
            } else {
              console.log('No guide assigned to this group');
            }
          } else {
            console.log('No group data available');
          }
          
          clearTimeout(hardTimeoutId);
          setSubmission(submissionData);
          setSubmissionLoading(false);
        } catch (apiPrefixError) {
          console.error('Error with /api prefix, trying without prefix:', apiPrefixError);
          console.log('Request failed details:', apiPrefixError.response?.status, apiPrefixError.response?.statusText);
          
          // If that fails, try without the /api prefix
          console.log('Attempting fetch without /api prefix...');
          const backupResponse = await api.get(`/submissions/${id}`);
          console.log('Submission data received from backup endpoint:', backupResponse.data);
          
          // Validate backup response structure
          if (!backupResponse.data || !backupResponse.data.data) {
            console.error('Invalid backup API response structure:', backupResponse.data);
            throw new Error('Invalid backup API response structure');
          }
          
          // Debug group and guide information
          const submissionData = backupResponse.data.data;
          
          // Validate critical submission data
          if (!submissionData._id) {
            console.error('Backup submission data missing ID:', submissionData);
            throw new Error('Backup submission data is incomplete');
          }
          
          if (submissionData.group) {
            console.log('Group data (backup):', submissionData.group);
            if (submissionData.group.guide) {
              console.log('Guide data (backup):', {
                id: submissionData.group.guide._id || submissionData.group.guide,
                guideName: submissionData.group.guide.name || 'Unknown'
              });
            } else {
              console.log('No guide assigned to this group (backup)');
            }
          } else {
            console.log('No group data available (backup)');
          }
          
          clearTimeout(hardTimeoutId);
          setSubmission(submissionData);
          setSubmissionLoading(false);
        }
      } catch (err) {
        clearTimeout(hardTimeoutId);
        console.error('Error fetching submission:', err);
        console.error('Error details:', err.response?.status, err.response?.statusText, err.response?.data);
        
        let errorMessage = 'Error loading submission: ';
        
        // Enhanced error messaging
        if (err.response?.status === 500) {
          errorMessage += 'Server error occurred. Please try again later.';
        } else if (err.response?.status === 401) {
          errorMessage += 'Authentication error. Try logging out and back in.';
        } else if (err.response?.status === 404) {
          errorMessage += 'Submission not found. It may have been deleted.';
        } else {
          errorMessage += (err.response?.data?.message || err.message);
        }
        
        setError(errorMessage);
        setSubmissionLoading(false);
      }
    };
    
    fetchSubmission();
  }, [id, retryCount]);
  
  const handleDeleteClick = () => {
    setDeleteDialogOpen(true);
  };
  
  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
  };
  
  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      // Make sure we use the API url consistently
      console.log('Attempting to delete submission with ID:', id);
      
      // Ensure auth token is set
      const token = localStorage.getItem('token');
      if (token) {
        setAuthToken(token);
      }
      
      try {
        // First attempt with the direct endpoint (no /api prefix since baseURL includes it)
        await api.delete(`/submissions/${id}`);
        console.log('Submission deleted successfully');
      } catch (directEndpointError) {
        console.error('Error with direct endpoint, trying with /api prefix as fallback:', directEndpointError);
        
        // If that fails, try with the /api prefix
        await api.delete(`/api/submissions/${id}`);
        console.log('Submission deleted successfully via fallback endpoint');
      }
      
      setDeleteDialogOpen(false);
      // Navigate back to submissions list after successful deletion
      navigate('/submissions');
    } catch (err) {
      console.error('Error deleting submission:', err);
      console.error('Error details:', err.response?.data);
      
      // Add custom error message for permission issues
      if (err.response?.status === 403) {
        setError('Permission denied: You do not have the right permissions to delete this submission.');
      } else {
        setError('Failed to delete submission: ' + (err.response?.data?.message || err.message));
      }
      
      setDeleting(false);
      setDeleteDialogOpen(false);
    }
  };
  
  if (submissionLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  
  if (error) {
    // Check if the error is related to incomplete user data
    const isAuthError = error.includes('User data is incomplete') || 
                        (user && !user._id) ||
                        error.includes('Authentication');
    
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
        
        <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button 
            startIcon={<ArrowBackIcon />} 
            onClick={() => window.history.back()} 
            variant="outlined"
          >
            Go Back
          </Button>
          
          <Button 
            onClick={handleRetry} 
            variant="contained"
            color="warning"
            disabled={submissionLoading}
          >
            {submissionLoading ? 'Retrying...' : 'Retry'}
          </Button>
          
          {isAuthError && (
            <Button 
              variant="contained"
              color="primary"
              onClick={() => {
                // Attempt to fix the auth issue
                console.log('Attempting to fix auth issue');
                
                try {
                  // Import jwt-decode within handler
                  import('jwt-decode').then(module => {
                    const jwt_decode = module.default;
                    const token = localStorage.getItem('token');
                    
                    if (token) {
                      const decodedToken = jwt_decode(token);
                      const tokenUserId = decodedToken.id || decodedToken._id || decodedToken.userId || decodedToken.sub;
                      
                      if (tokenUserId) {
                        // Create a complete user object with ID from token
                        const fixedUser = {
                          _id: tokenUserId,
                          role: user?.role || decodedToken.role || 'guide',
                          name: user?.name || decodedToken.name || 'User'
                        };
                        
                        // Update the Redux store with complete user data
                        dispatch(setCredentials({ 
                          user: fixedUser, 
                          token 
                        }));
                        
                        // Clear the error and retry
                        setError('');
                        setRetryCount(prev => prev + 1);
                      } else {
                        alert('Could not extract user ID from token. Please try logging out and back in.');
                      }
                    } else {
                      alert('No authentication token found. Please log in again.');
                      navigate('/login');
                    }
                  });
                } catch (err) {
                  console.error('Failed to fix authentication:', err);
                  alert('Failed to fix authentication. Please try logging out and back in.');
                }
              }}
            >
              Fix Authentication
            </Button>
          )}
          
          <Button 
            onClick={() => window.location.reload()} 
            variant="contained"
            color="secondary"
          >
            Reload Page
          </Button>
          
          <Button 
            variant="outlined"
            color="error"
            onClick={() => {
              localStorage.removeItem('token');
              navigate('/login');
            }}
          >
            Logout & Redirect
          </Button>
        </Box>
        
        {process.env.NODE_ENV !== 'production' && (
          <Paper sx={{ p: 2, mt: 2, backgroundColor: '#f5f5f5' }}>
            <Typography variant="subtitle2" gutterBottom>Debug Information</Typography>
            <Box sx={{ fontSize: '12px', fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
              <strong>Submission ID:</strong> {id}<br />
              <strong>User:</strong> {user ? `${user.name || 'Unknown'} (${user._id || 'No ID'}, ${user.role || 'No role'})` : 'Not logged in'}<br />
              <strong>Authentication:</strong> {localStorage.getItem('token') ? 'Token exists' : 'No token'}<br />
              <strong>API Base URL:</strong> {process.env.REACT_APP_API_URL || '/api'}<br />
              <strong>Retry Count:</strong> {retryCount}<br />
              <strong>Auth Refresh Attempted:</strong> {window.authRefreshAttempted ? 'Yes' : 'No'}<br />
            </Box>
          </Paper>
        )}
      </Box>
    );
  }
  
  if (!submission) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="warning">Submission not found</Alert>
        <Button 
          startIcon={<ArrowBackIcon />} 
          onClick={() => window.history.back()} 
          sx={{ mt: 2 }}
        >
          Go Back
        </Button>
      </Box>
    );
  }
  
  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => window.history.back()}
            sx={{ mr: 2 }}
          >
            Back
          </Button>
          <Typography variant="h4">
            {submission.title}
          </Typography>
          <Chip 
            label={submission.status.replace('_', ' ').toUpperCase()} 
            color={statusColors[submission.status] || 'default'}
            sx={{ ml: 2 }}
          />
        </Box>
        
        {canDelete() && (
          <Button
            variant="outlined"
            color="error"
            onClick={handleDeleteClick}
            startIcon={<DeleteIcon />}
          >
            Delete
          </Button>
        )}
      </Box>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>Details</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2">Project</Typography>
            <Typography variant="body1" gutterBottom>
              {submission.project?.title || 'No project'}
            </Typography>
            
            <Typography variant="subtitle2">Group</Typography>
            <Typography variant="body1" gutterBottom>
              {submission.group?.name || 'No group'}
            </Typography>
            
            <Typography variant="subtitle2">Submitted By</Typography>
            <Typography variant="body1" gutterBottom>
              {submission.submittedBy?.name || 'Unknown'}
            </Typography>
            
            <Typography variant="subtitle2">Submission Date</Typography>
            <Typography variant="body1" gutterBottom>
              {new Date(submission.submissionDate).toLocaleString()}
            </Typography>
          </Grid>
          
          <Grid item xs={12} md={6}>
            {submission.milestone && (
              <>
                <Typography variant="subtitle2">Milestone</Typography>
                <Typography variant="body1" gutterBottom>
                  {submission.milestone?.title || 'General Submission'}
                </Typography>
              </>
            )}
          </Grid>
        </Grid>
      </Paper>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>Description</Typography>
        <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
          {submission.description || 'No description provided'}
        </Typography>
      </Paper>
      
      {submission.attachments && submission.attachments.length > 0 && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>Attachments</Typography>
          <FileAttachmentList attachments={submission.attachments} title="Submission Attachments" />
        </Paper>
      )}
      
      {submission.feedback && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>Feedback</Typography>
          <Alert severity="info" sx={{ mb: 2 }}>
            <Typography variant="subtitle2">
              From: {submission.feedback.providedBy?.name || 'Guide'} 
              {submission.feedback.dateProvided && ` (${new Date(submission.feedback.dateProvided).toLocaleString()})`}
            </Typography>
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
              {submission.feedback.content || 'No feedback content'}
            </Typography>
            
            {/* Display feedback attachments if present */}
            {submission.feedback.attachments && submission.feedback.attachments.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <FileAttachmentList 
                  attachments={submission.feedback.attachments} 
                  title="Feedback Attachments" 
                />
              </Box>
            )}
          </Alert>
        </Paper>
      )}
      
      {/* Guide Verification Status */}
      {submission.requireGuideVerification && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Guide Verification:
          </Typography>
          <Chip 
            icon={
              submission.guideVerification?.status === 'approved' || submission.status === 'approved' ? (
                <VerifiedIcon fontSize="small" />
              ) : (
                <PendingIcon fontSize="small" />
              )
            }
            label={
              submission.guideVerification?.status === 'approved' || submission.status === 'approved'
                ? 'Verified by Guide' 
                : submission.guideVerification?.status === 'rejected'
                  ? 'Rejected by Guide'
                  : 'Pending Guide Verification'
            }
            color={
              submission.guideVerification?.status === 'approved' || submission.status === 'approved'
                ? 'success' 
                : submission.guideVerification?.status === 'rejected'
                  ? 'error'
                  : 'warning'
            }
          />
          
          {submission.guideVerification?.feedback && (
            <Box sx={{ mt: 1, ml: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Guide Feedback: {submission.guideVerification.feedback}
              </Typography>
            </Box>
          )}
          
          {/* Show verify button for guides if not yet verified */}
          {user?.role === 'guide' && 
           submission.group?.guide === user._id && 
           submission.guideVerification?.status === 'pending' && 
           submission.status !== 'approved' && (
            <Button
              variant="contained"
              color="primary"
              size="small"
              sx={{ mt: 1, height: '32px', minWidth: '100px' }}
              onClick={() => navigate(`/submissions/${submission._id}/review`)}
            >
              Verify Now
            </Button>
          )}
        </Box>
      )}
      
      {/* Coordinator Verification Status */}
      {submission.requireGuideVerification && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Coordinator Verification:
          </Typography>
          <Chip 
            icon={
              submission.coordinatorVerification?.status === 'approved' || submission.status === 'approved' ? (
                <VerifiedIcon fontSize="small" />
              ) : (
                <PendingIcon fontSize="small" />
              )
            }
            label={
              submission.coordinatorVerification?.status === 'approved' || submission.status === 'approved'
                ? 'Verified by Coordinator' 
                : submission.coordinatorVerification?.status === 'rejected'
                  ? 'Rejected by Coordinator'
                  : 'Pending Coordinator Verification'
            }
            color={
              submission.coordinatorVerification?.status === 'approved' || submission.status === 'approved'
                ? 'success' 
                : submission.coordinatorVerification?.status === 'rejected'
                  ? 'error'
                  : 'warning'
            }
          />
          
          {submission.coordinatorVerification?.feedback && (
            <Box sx={{ mt: 1, ml: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Coordinator Feedback: {submission.coordinatorVerification.feedback}
              </Typography>
            </Box>
          )}
          
          {/* Show coordinator attachments if any */}
          {submission.coordinatorVerification?.attachments && submission.coordinatorVerification.attachments.length > 0 && (
            <Box sx={{ mt: 2, ml: 1 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Coordinator Attachments:
              </Typography>
              <FileAttachmentList 
                attachments={submission.coordinatorVerification.attachments} 
                title="Coordinator Attachments" 
              />
            </Box>
          )}
        </Box>
      )}
      
      {/* Student view of verification attachments */}
      {user?.role === 'student' && (
        <>
          {/* Show guide attachments section if there are guide attachments */}
          {submission.guideVerification?.attachments && submission.guideVerification.attachments.length > 0 && (
            <Paper sx={{ p: 3, mb: 3, mt: 3 }}>
              <Typography variant="h6" gutterBottom>Guide Attachments</Typography>
              <FileAttachmentList 
                attachments={submission.guideVerification.attachments} 
                title="Guide Verification Attachments" 
              />
            </Paper>
          )}
          
          {/* Show coordinator attachments section if there are coordinator attachments */}
          {submission.coordinatorVerification?.attachments && submission.coordinatorVerification.attachments.length > 0 && (
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" gutterBottom>Coordinator Attachments</Typography>
              <FileAttachmentList 
                attachments={submission.coordinatorVerification.attachments} 
                title="Coordinator Verification Attachments" 
              />
            </Paper>
          )}
        </>
      )}
      
      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-description"
      >
        <DialogTitle id="alert-dialog-title">
          {"Delete Submission?"}
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="alert-dialog-description">
            Are you sure you want to delete this submission? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel} disabled={deleting}>
            Cancel
          </Button>
          <Button 
            onClick={handleDeleteConfirm} 
            color="error" 
            autoFocus
            disabled={deleting}
            startIcon={deleting ? <CircularProgress size={20} /> : <DeleteIcon />}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

const App = () => {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const loading = useSelector(state => state.auth.loading);
  
  // Create theme
  const theme = createTheme({
    palette: {
      primary: {
        main: '#1976d2',
      },
      secondary: {
        main: '#f50057',
      },
    },
    typography: {
      fontFamily: [
        '-apple-system',
        'BlinkMacSystemFont',
        '"Segoe UI"',
        'Roboto',
        '"Helvetica Neue"',
        'Arial',
        'sans-serif',
      ].join(','),
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
          },
        },
      },
    },
  });
  
  // Initialize auth state on app load
  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          console.log('Initializing auth with token');
          // Set the token in the API service
          setAuthToken(token);
          
          // Check if token is valid and not expired
          const decodedToken = jwt_decode(token);
          if (decodedToken.exp * 1000 < Date.now()) {
            console.log('Token is expired, removing from localStorage');
            localStorage.removeItem('token');
            setAuthToken(null);
            return;
          }
          
          // Refresh the auth state
          const result = await dispatch(refresh());
          if (result.error) {
            console.error('Failed to refresh auth state:', result.error);
            localStorage.removeItem('token');
            setAuthToken(null);
          }
        } catch (error) {
          console.error('Failed to initialize auth:', error);
          localStorage.removeItem('token');
          setAuthToken(null);
        }
      } else {
        console.log('No auth token found, setting loading to false');
        // If no token, set loading to false immediately
        dispatch({ type: 'auth/setLoading', payload: false });
      }
    };

    initializeAuth();
  }, [dispatch]);
  
  // Show loading state while initializing auth
  if (loading) {
    return (
      <Box sx={{ 
        display: 'flex', 
        flexDirection: 'column',
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        gap: 2
      }}>
        <CircularProgress size={60} />
        <Typography variant="h6">Loading application...</Typography>
      </Box>
    );
  }
  
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/dashboard" />} />
            <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to="/dashboard" />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
            
            {/* Protected routes */}
            <Route path="/" element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="profile" element={<Profile />} />
              <Route path="settings" element={<Settings />} />
              
              {/* Projects */}
              <Route path="projects">
                <Route index element={<Projects />} />
                <Route path=":id" element={<ProjectDetail />} />
                <Route path="create" element={<ProjectForm />} />
                <Route path="edit/:id" element={<ProjectForm />} />
              </Route>
              
              {/* Groups */}
              <Route path="groups">
                <Route index element={<Groups />} />
                <Route path=":id" element={<GroupDetail />} />
                <Route path="create" element={<GroupForm />} />
                <Route path="edit/:id" element={<GroupForm />} />
                <Route path="broadcast" element={<BroadcastPage />} />
              </Route>
              
              {/* Submissions */}
              <Route path="submissions">
                <Route index element={
                  <ProtectedRoute redirectTo="/unauthorized">
                    <Submissions />
                  </ProtectedRoute>
                } />
                <Route path=":id" element={
                  <ProtectedRoute redirectTo="/unauthorized">
                    <SubmissionDetail />
                  </ProtectedRoute>
                } />
                <Route path="new" element={
                  <ProtectedRoute
                    roles={['guide', 'coordinator']}
                    redirectTo="/unauthorized"
                  >
                    <SubmissionForm />
                  </ProtectedRoute>
                } />
                <Route path=":id/edit" element={
                  <ProtectedRoute redirectTo="/unauthorized">
                    <SubmissionForm />
                  </ProtectedRoute>
                } />
                <Route path=":id/revise" element={
                  <ProtectedRoute redirectTo="/unauthorized">
                    <SubmissionForm />
                  </ProtectedRoute>
                } />
                <Route path=":id/response" element={
                  <ProtectedRoute 
                    roles={['student']} 
                    redirectTo="/unauthorized"
                  >
                    <StudentSubmissionResponse />
                  </ProtectedRoute>
                } />
                <Route path=":id/review" element={
                  <ProtectedRoute 
                    roles={['guide']} 
                    redirectTo="/unauthorized"
                  >
                    <GuideSubmissionView />
                  </ProtectedRoute>
                } />
                <Route path="create" element={
                  <ProtectedRoute>
                    <SubmissionForm />
                  </ProtectedRoute>
                } />
                <Route path="verify/:id" element={
                  <ProtectedRoute roles={['guide']} redirectTo="/unauthorized">
                    <GuideVerificationView />
                  </ProtectedRoute>
                } />
              </Route>
              
              {/* Forum routes - Renamed from NewForum */}
              <Route path="forum">
                <Route index element={<NewForum />} />
                <Route path="create" element={<NewForumPost />} />
                <Route path=":id" element={<NewForumPost />} />
                {/* Add a catch-all redirect for any other paths */}
                <Route path="*" element={<Navigate to="/forum" replace />} />
              </Route>
              
              {/* Reports route - Guide and Coordinator only */}
              <Route path="reports" element={
                <ProtectedRoute roles={['guide', 'coordinator']} redirectTo="/unauthorized">
                  <Reports />
                </ProtectedRoute>
              } />
              
              {/* Users - Coordinator only */}
              <Route path="users">
                <Route path="guides" element={
                  <ProtectedRoute requiredRole="coordinator">
                    <Guides />
                  </ProtectedRoute>
                } />
                <Route path="students" element={
                  <ProtectedRoute requiredRole="coordinator">
                    <Students />
                  </ProtectedRoute>
                } />
              </Route>
              
              {/* Calendar */}
              <Route path="calendar" element={
                <div>Calendar Page - To be implemented</div>
              } />
              
              {/* Reports - Coordinator only */}
              <Route path="reports" element={
                <ProtectedRoute requiredRole="coordinator">
                  <div>Reports Page - To be implemented</div>
                </ProtectedRoute>
              } />
              
              {/* Admin routes */}
              <Route path="admin">
                <Route index element={<AdminDashboard />} />
                <Route path="coordinators" element={<CoordinatorsList />} />
                <Route path="coordinators/create" element={<CreateCoordinator />} />
                <Route path="users" element={
                  <ProtectedRoute requiredRole="admin">
                    <div>User Management - To be implemented</div>
                  </ProtectedRoute>
                } />
                <Route path="departments" element={
                  <ProtectedRoute requiredRole="admin">
                    <div>Department Settings - To be implemented</div>
                  </ProtectedRoute>
                } />
                <Route path="reports" element={
                  <ProtectedRoute requiredRole="admin">
                    <div>System Reports - To be implemented</div>
                  </ProtectedRoute>
                } />
              </Route>
              
              {/* Forms - Coordinator and Students */}
              <Route path="forms">
                <Route index element={
                  <ProtectedRoute roles={['coordinator']} redirectTo="/unauthorized">
                    <FormsPage />
                  </ProtectedRoute>
                } />
                <Route path="student" element={
                  <ProtectedRoute roles={['student']} redirectTo="/unauthorized">
                    <StudentForms />
                  </ProtectedRoute>
                } />
                <Route path=":formId/responses" element={
                  <ProtectedRoute roles={['coordinator']} redirectTo="/unauthorized">
                    <FormResponses />
                  </ProtectedRoute>
                } />
                <Route path=":formId/responses/:responseId" element={
                  <ProtectedRoute roles={['coordinator']} redirectTo="/unauthorized">
                    <FormResponseDetail />
                  </ProtectedRoute>
                } />
                <Route path=":formId/student-form" element={
                  <ProtectedRoute roles={['student']} redirectTo="/unauthorized">
                    <StudentForm />
                  </ProtectedRoute>
                } />
              </Route>
            </Route>
            
            {/* Debug Routes */}
            <Route path="/debug">
              <Route path="file-access" element={
                <MainLayout>
                  <FileAccessPage />
                </MainLayout>
              } />
            </Route>
            
            {/* NotFound */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </LocalizationProvider>
    </ThemeProvider>
  );
};

export default App;