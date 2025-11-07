import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Grid,
  CircularProgress,
  Alert,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Card,
  CardContent,
  Chip
} from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import api from '../../services/api';
import FileAttachmentList from '../../components/FileAttachmentList';

// Icons
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import DescriptionIcon from '@mui/icons-material/Description';
import VerifiedIcon from '@mui/icons-material/Verified';
import PendingIcon from '@mui/icons-material/Pending';
import AssignmentIcon from '@mui/icons-material/Assignment';
import GroupIcon from '@mui/icons-material/Group';
import PersonIcon from '@mui/icons-material/Person';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';

const StudentSubmissionResponse = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [responseText, setResponseText] = useState('');
  const [files, setFiles] = useState([]);
  const [networkChecked, setNetworkChecked] = useState(false);
  
  // Check network connection first
  useEffect(() => {
    const checkApiConnection = async () => {
      try {
        // Ensure we're using the correct API test endpoint
        const testUrl = '/api/test';
        console.log('Testing API connection with:', testUrl);
        const response = await api.get(testUrl);
        console.log('API connection test:', response.data);
        setNetworkChecked(true);
      } catch (err) {
        console.error('API connection test failed:', err);
        const errorMsg = 'Unable to connect to the server. Please check your network connection and ensure the backend server is running.';
        setError(errorMsg);
        setLoading(false);
        
        // Log detailed error for debugging
        console.error('API connection details:', {
          message: err.message,
          code: err.code,
          baseURL: api.defaults.baseURL,
          response: err.response,
          request: err.request ? 'Request sent but no response' : 'Request not sent'
        });
      }
    };
    
    checkApiConnection();
  }, []);
  
  // Then fetch submission data once we confirm network connection
  useEffect(() => {
    if (!networkChecked) return;
    
    const fetchSubmission = async () => {
      setLoading(true);
      try {
        console.log('Fetching submission with ID:', id);
        
        // First, try with /api prefix
        try {
          console.log('Attempting to fetch with /api prefix');
          const response = await api.get(`/api/submissions/${id}`);
          console.log('Submission data received:', response.data);
          
          if (!response.data.data) {
            throw new Error('No submission data returned from API');
          }
          
          setSubmission(response.data.data);
          
          // If there's an existing student response, load it
          if (response.data.data.studentResponse) {
            console.log('Found existing student response:', response.data.data.studentResponse);
            setResponseText(response.data.data.studentResponse.text || '');
          }
          
          setLoading(false);
        } catch (apiPrefixError) {
          console.error('Error with /api prefix, trying without prefix:', apiPrefixError);
          
          // If that fails, try without /api prefix as fallback
          const backupResponse = await api.get(`/submissions/${id}`);
          console.log('Submission data received from backup endpoint:', backupResponse.data);
          
          if (!backupResponse.data.data) {
            throw new Error('No submission data returned from API (backup endpoint)');
          }
          
          setSubmission(backupResponse.data.data);
          
          // If there's an existing student response, load it
          if (backupResponse.data.data.studentResponse) {
            console.log('Found existing student response:', backupResponse.data.data.studentResponse);
            setResponseText(backupResponse.data.data.studentResponse.text || '');
          }
          
          setLoading(false);
        }
      } catch (err) {
        console.error('Error fetching submission:', err);
        const errorMessage = err.response?.data?.message || 'Failed to load submission data';
        console.error('Error details:', {
          status: err.response?.status,
          message: errorMessage,
          submissionId: id
        });
        setError(errorMessage);
        setLoading(false);
      }
    };
    
    fetchSubmission();
  }, [id, networkChecked]);
  
  const handleFileChange = (e) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles([...files, ...newFiles]);
    }
  };
  
  const handleRemoveFile = (index) => {
    const updatedFiles = [...files];
    updatedFiles.splice(index, 1);
    setFiles(updatedFiles);
  };
  
  const uploadFiles = async () => {
    if (files.length === 0) {
      return [];
    }
    
    try {
      const formDataFiles = new FormData();
      files.forEach(file => {
        formDataFiles.append('files', file);
      });
      
      const response = await api.post('/api/uploads', formDataFiles, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      return response.data.data || [];
    } catch (error) {
      console.error('Error uploading files:', error);
      throw error;
    }
  };
  
  const handleSubmit = async () => {
    if (!responseText.trim() && files.length === 0) {
      setError('Please provide a response text or upload files');
      return;
    }
    
    setSubmitting(true);
    setError('');
    
    try {
      let attachments = [];
      
      if (files.length > 0) {
        try {
          console.log('Uploading files:', files.map(f => f.name));
          attachments = await uploadFiles();
          console.log('Files uploaded successfully:', attachments);
        } catch (uploadError) {
          console.error('Error in file upload:', uploadError);
          setError(`Error uploading files: ${uploadError.message || 'Unknown error'}`);
          setSubmitting(false);
          return;
        }
      }
      
      console.log('Submitting response with data:', {
        text: responseText,
        attachments,
        submissionId: id
      });
      
      // Try with /api prefix first
      try {
        const submissionResponse = await api.post(`/api/submissions/${id}/response`, {
          text: responseText,
          attachments
        });
        
        console.log('Submission response success:', submissionResponse.data);
        setSuccess('Your response has been submitted successfully');
        setFiles([]);
        
        setTimeout(() => {
          if (submission?.group?._id) {
            navigate(`/groups/${submission.group._id}`);
          } else {
            navigate('/submissions');
          }
        }, 2000);
      } catch (apiPrefixError) {
        console.error('Error with /api prefix, trying without prefix:', apiPrefixError);
        
        // Fallback to no /api prefix
        const backupResponse = await api.post(`/submissions/${id}/response`, {
          text: responseText,
          attachments
        });
        
        console.log('Submission response success from backup endpoint:', backupResponse.data);
        setSuccess('Your response has been submitted successfully');
        setFiles([]);
        
        setTimeout(() => {
          if (submission?.group?._id) {
            navigate(`/groups/${submission.group._id}`);
          } else {
            navigate('/submissions');
          }
        }, 2000);
      }
    } catch (err) {
      console.error('Error submitting response:', err);
      let errorMessage = 'Failed to submit response';
      
      if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      console.error('Submission error details:', {
        status: err.response?.status,
        message: errorMessage,
        submissionId: id
      });
      
      setError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };
  
  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Paper sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
            <CircularProgress size={60} thickness={4} />
            <Typography variant="h6" sx={{ mt: 3 }}>
              Loading submission...
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Submission ID: {id}
            </Typography>
            {error && (
              <Alert severity="error" sx={{ mt: 3, width: '100%', maxWidth: 500 }}>
                {error}
              </Alert>
            )}
          </Box>
        </Paper>
      </Box>
    );
  }
  
  if (!submission) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          <Typography variant="h6">Submission not found</Typography>
          <Typography variant="body1" sx={{ mt: 1 }}>
            The submission with ID: {id} could not be found. This might be because:
          </Typography>
          <ul>
            <li>The submission may have been deleted</li>
            <li>You may not have permission to view this submission</li>
            <li>There might be a connection issue with the server</li>
          </ul>
          {error && (
            <Typography variant="body2" color="error" sx={{ mt: 1 }}>
              Error details: {error}
            </Typography>
          )}
        </Alert>
        <Button 
          variant="outlined" 
          startIcon={<ArrowBackIcon />} 
          onClick={() => navigate(-1)}
          sx={{ mt: 2 }}
        >
          Go Back
        </Button>
        <Button 
          variant="contained" 
          color="primary" 
          onClick={() => window.location.reload()}
          sx={{ mt: 2, ml: 2 }}
        >
          Retry
        </Button>
      </Box>
    );
  }
  
  return (
    <Box sx={{ p: 3 }}>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Button 
            variant="outlined" 
            startIcon={<ArrowBackIcon />} 
            onClick={() => navigate(`/groups/${submission.group._id}`)}
            sx={{ mr: 2 }}
          >
            Back to Group
          </Button>
          <Typography variant="h5" component="h1">
            Submit Response
          </Typography>
        </Box>
        
        <Divider sx={{ my: 2 }} />
        
        {/* Submission info */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Typography variant="h6" gutterBottom>
              {submission.title}
            </Typography>
            <Chip 
              label={submission.status} 
              color={
                submission.status === 'approved' ? 'success' : 
                submission.status === 'changes_requested' ? 'warning' : 
                'default'
              } 
              size="small"
              sx={{ mb: 2 }}
            />
            </Box>
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <AssignmentIcon sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                <Typography variant="body2" color="text.secondary">
                  Project: {submission.project?.title || 'No project information'}
                </Typography>
              </Box>
              
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <GroupIcon sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                <Typography variant="body2" color="text.secondary">
                  Group: {submission.group?.name || 'No group information'}
                </Typography>
              </Box>
              
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <PersonIcon sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                <Typography variant="body2" color="text.secondary">
                  Submitted by: {submission.submittedBy?.name || 'Unknown'}
                </Typography>
              </Box>
              
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <CalendarTodayIcon sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                <Typography variant="body2" color="text.secondary">
                  Submission Date: {new Date(submission.submissionDate || submission.createdAt).toLocaleDateString()}
                </Typography>
              </Box>
            </Box>
            
            {/* Guide Verification Status */}
            {submission.requireGuideVerification && (
              <Box sx={{ mt: 1, mb: 2 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Guide Verification:
                </Typography>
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
                      ? 'Verified by Guide' 
                      : submission.guideVerification?.status === 'rejected'
                        ? 'Rejected by Guide'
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
              </Box>
            )}
                
            {/* Coordinator Verification Status */}
            {submission.requireGuideVerification && submission.coordinatorVerification && (
              <Box sx={{ mt: 1, mb: 2 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Coordinator Verification:
                </Typography>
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
                      ? 'Verified by Coordinator' 
                      : submission.coordinatorVerification?.status === 'rejected'
                        ? 'Rejected by Coordinator'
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
                />
              </Box>
            )}
            
            <Typography variant="body1" sx={{ mb: 2 }}>
              {submission.description}
            </Typography>
            
            {submission.deadline && (
              <Typography variant="body2" color="text.secondary">
                Due by: {new Date(submission.deadline).toLocaleDateString()}
              </Typography>
            )}
            
            {/* Display submission attachments if present */}
            {submission.attachments && submission.attachments.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <FileAttachmentList 
                  attachments={submission.attachments} 
                  title="Submission Attachments" 
                />
              </Box>
            )}
          </CardContent>
        </Card>
        
        {/* Display previous response if it exists */}
        {submission.studentResponse && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>Your Previous Response</Typography>
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography variant="body1">
                {submission.studentResponse.text || 'No text provided'}
              </Typography>
              
              {submission.studentResponse.attachments?.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <FileAttachmentList 
                    attachments={submission.studentResponse.attachments} 
                    title="Response Attachments" 
                  />
                </Box>
              )}
            </Paper>
          </Box>
        )}
        
        {/* Display Guide Verification Attachments if present */}
        {submission.guideVerification?.attachments && submission.guideVerification.attachments.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>Guide Verification Files</Typography>
            <Paper variant="outlined" sx={{ p: 2 }}>
              <FileAttachmentList 
                attachments={submission.guideVerification.attachments} 
                title="Guide Verification Attachments" 
              />
            </Paper>
          </Box>
        )}
        
        {/* Display Coordinator Verification Attachments if present */}
        {submission.coordinatorVerification?.attachments && submission.coordinatorVerification.attachments.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>Coordinator Verification Files</Typography>
            <Paper variant="outlined" sx={{ p: 2 }}>
              <FileAttachmentList 
                attachments={submission.coordinatorVerification.attachments} 
                title="Coordinator Verification Attachments" 
              />
            </Paper>
          </Box>
        )}
        
        {/* New Response Form */}
        <Box sx={{ mt: 4 }}>
          <Typography variant="h6" gutterBottom>Your Response</Typography>
          
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          
          {success && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {success}
            </Alert>
          )}
          
          <TextField
            fullWidth
            label="Response"
            multiline
            rows={6}
            value={responseText}
            onChange={(e) => setResponseText(e.target.value)}
            margin="normal"
            variant="outlined"
            placeholder="Type your response here..."
          />
          
          <Box sx={{ mt: 3 }}>
            <Typography variant="subtitle1" gutterBottom>
              Attachments
            </Typography>
            
            <input
              accept="*/*"
              style={{ display: 'none' }}
              id="upload-file-button"
              type="file"
              multiple
              onChange={handleFileChange}
            />
            <label htmlFor="upload-file-button">
              <Button
                variant="outlined"
                component="span"
                startIcon={<CloudUploadIcon />}
              >
                Upload Files
              </Button>
            </label>
            
            {files.length > 0 && (
              <List>
                {files.map((file, index) => (
                  <ListItem
                    key={index}
                    secondaryAction={
                      <IconButton edge="end" aria-label="delete" onClick={() => handleRemoveFile(index)}>
                        <DeleteIcon />
                      </IconButton>
                    }
                  >
                    <ListItemIcon>
                      <InsertDriveFileIcon />
                    </ListItemIcon>
                    <ListItemText
                      primary={file.name}
                      secondary={`${(file.size / 1024).toFixed(2)} KB`}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Box>
          
          <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              variant="contained"
              color="primary"
              startIcon={<SaveIcon />}
              onClick={handleSubmit}
              disabled={submitting || (!responseText.trim() && files.length === 0)}
              sx={{ bgcolor: 'primary.main' }}
            >
              {submitting ? 'Submitting...' : 'Submit Response'}
            </Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};

export default StudentSubmissionResponse; 