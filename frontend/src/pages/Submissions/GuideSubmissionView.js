import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Divider,
  Button,
  TextField,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Collapse
} from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import api from '../../services/api';
import DebugFileAccess from '../../components/DebugFileAccess';
import FileAccessTest from './FileAccessTest';
import FileAttachmentList from '../../components/FileAttachmentList';

// Icons
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import FeedbackIcon from '@mui/icons-material/Feedback';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import PersonIcon from '@mui/icons-material/Person';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import BugReportIcon from '@mui/icons-material/BugReport';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import VerifiedIcon from '@mui/icons-material/Verified';
import PendingIcon from '@mui/icons-material/Pending';

const GuideSubmissionView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [permissionError, setPermissionError] = useState(false);
  
  const [feedbackText, setFeedbackText] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  const [currentDebugFile, setCurrentDebugFile] = useState(null);
  const [files, setFiles] = useState([]);
  
  // Fetch submission data
  useEffect(() => {
    const fetchSubmission = async () => {
      setLoading(true);
      setError('');
      setPermissionError(false);
      try {
        console.log('Fetching submission with ID:', id);
        const response = await api.get(`/submissions/${id}`);
        
        if (!response.data.data) {
          throw new Error('No submission data returned from API');
        }
        
        console.log('Submission data received:', response.data.data);
        
        // Check if the student response exists and has data
        if (response.data.data.studentResponse) {
          console.log('Student response found:', {
            text: response.data.data.studentResponse.text ? 'Present' : 'None',
            attachments: response.data.data.studentResponse.attachments?.length || 0,
            submittedBy: response.data.data.studentResponse.submittedBy?.name || 'Unknown'
          });
        } else {
          console.log('No student response found');
        }
        
        setSubmission(response.data.data);
        
        // If there's existing feedback, load it
        if (response.data.data.feedback?.content) {
          setFeedbackText(response.data.data.feedback.content);
        }
        
        setLoading(false);
      } catch (err) {
        console.error('Error fetching submission:', err);
        const errorMessage = err.response?.data?.message || 'Failed to load submission data';
        
        // Check if this is a permission error
        if (err.response?.status === 403) {
          setPermissionError(true);
          setError('You do not have permission to view this submission. Only the assigned guide or coordinator can access this page.');
        } else {
          setError(errorMessage);
        }
        
        setLoading(false);
      }
    };
    
    fetchSubmission();
  }, [id]);
  
  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString();
  };
  
  // Add file handling functions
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
  
  // Upload files to server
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
  
  // Handle feedback submission
  const handleSubmitFeedback = async (newStatus) => {
    if (!feedbackText.trim() && newStatus !== 'approved') {
      setError('Please provide feedback before submitting.');
      return;
    }

    setSubmittingFeedback(true);
    setError('');
    setSuccess('');

    try {
      // Upload any attached files
      let attachments = [];
      if (files.length > 0) {
        try {
          console.log('Uploading feedback files:', files.map(f => f.name));
          attachments = await uploadFiles();
          console.log('Files uploaded successfully:', attachments);
        } catch (uploadError) {
          console.error('Error in file upload:', uploadError);
          setError(`Error uploading files: ${uploadError.message || 'Unknown error'}`);
          setSubmittingFeedback(false);
          return;
        }
      }

      const response = await api.post(`/submissions/${id}/feedback`, {
        feedback: feedbackText,
        status: newStatus,
        attachments
      });

      setSuccess('Feedback submitted successfully!');
      setSubmission(response.data.data);
      setFiles([]);
      
      // Redirect back to submissions page after 1.5 seconds
      setTimeout(() => {
        navigate('/submissions');
      }, 1500);
    } catch (err) {
      console.error('Error submitting feedback:', err);
      setError(err.response?.data?.message || 'Failed to submit feedback');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  // Helper to format file URL properly - with multiple fallback strategies
  const formatFileUrl = (file) => {
    // If no file provided, return empty string
    if (!file) return '';
    
    console.log("Formatting URL for file:", JSON.stringify(file, null, 2));

    // STRATEGY 1: Use file ID directly (most reliable)
    if (file._id) {
      const directIdUrl = `/api/uploads/files/${file._id}`;
      console.log("Using file ID URL:", directIdUrl);
      return directIdUrl;
    }
    
    // STRATEGY 2: Use the URL property if it exists
    if (file.url) {
      // If URL is already absolute, use it directly
      if (file.url.startsWith('http')) {
        console.log("Using absolute URL:", file.url);
        return file.url;
      }
      
      // If URL is relative path starting with /uploads
      if (file.url.startsWith('/uploads/')) {
        console.log("Using relative URL:", file.url);
        return file.url;
      }
      
      // Add /uploads prefix if needed
      if (!file.url.startsWith('/')) {
        console.log("Adding /uploads prefix to URL:", `/uploads/${file.url}`);
        return `/uploads/${file.url}`;
      }
      
      console.log("Using URL as-is:", file.url);
      return file.url;
    }
    
    // STRATEGY 3: Extract filename from path and construct URL
    if (file.path) {
      try {
        // Get just the filename from the path (works for both Windows and Unix paths)
        const filename = file.path.split(/[\/\\]/).pop();
        
        // Try to determine the correct subfolder
        let subfolder = 'files';
        if (file.path.includes('/images/') || file.path.includes('\\images\\')) {
          subfolder = 'images';
        } else if (file.path.includes('/documents/') || file.path.includes('\\documents\\')) {
          subfolder = 'documents';
        } else if (file.path.includes('/other/') || file.path.includes('\\other\\')) {
          subfolder = 'other';
        }
        
        const constructedUrl = `/uploads/${subfolder}/${filename}`;
        console.log("Constructed URL from path:", constructedUrl);
        return constructedUrl;
      } catch (err) {
        console.error("Error extracting filename from path:", err);
      }
    }
    
    // STRATEGY 4: If we have originalname, try to use that
    if (file.originalname) {
      const url = `/uploads/files/${file.originalname.replace(/\s+/g, '_')}`;
      console.log("Using originalname for URL:", url);
      return url;
    }
    
    console.error("Failed to generate URL for file:", file);
    return '';
  };
  
  // Helper function to extract filename from path
  const getFilenameFromPath = (filePath) => {
    if (!filePath) return null;
    
    // Handle Windows and Unix paths
    const parts = filePath.split(/[\/\\]/);
    return parts[parts.length - 1];
  };
  
  // View file using filename approach as backup
  const viewFileByFilename = (file) => {
    let filename = null;
    
    // Try to get filename from originalname or name property
    if (file.originalname) {
      filename = file.originalname;
    } else if (file.name) {
      filename = file.name;
    } 
    // Or extract from path
    else if (file.path) {
      filename = getFilenameFromPath(file.path);
    }
    
    if (!filename) {
      console.error('Unable to determine filename for file:', file);
      return false;
    }
    
    // Use our direct file endpoint
    const url = `/api/uploads/file/${encodeURIComponent(filename)}`;
    console.log(`Opening file by filename: ${filename}`, url);
    
    // Try to open it
    window.open(url, '_blank');
    return true;
  };
  
  // View file handler
  const handleViewFile = (file) => {
    console.log('Viewing file:', file);
    
    // If we have a file ID, use the direct file access endpoint
    if (file._id) {
      console.log('Opening file by ID:', file._id);
      window.open(`${window.location.origin}/api/uploads/files/${file._id}`, '_blank');
      return;
    }
    
    // If we have a URL, open it
    if (file.url) {
      console.log('Opening file by URL:', file.url);
      // If it's a relative URL, convert to absolute
      if (file.url.startsWith('/')) {
        window.open(`${window.location.origin}${file.url}`, '_blank');
      } else {
        window.open(file.url, '_blank');
      }
      return;
    }
    
    // As a last resort, try opening by filename
    viewFileByFilename(file);
  };
  
  // Toggle debug information for a specific file
  const toggleDebugInfo = (file) => {
    if (currentDebugFile === file) {
      setCurrentDebugFile(null);
    } else {
      setCurrentDebugFile(file);
      setDebugMode(true);
    }
  };

  // Render file attachments
  const renderAttachments = (attachments, title) => {
    if (!attachments || attachments.length === 0) {
      return null;
    }
    
    return (
      <FileAttachmentList 
        attachments={attachments} 
        title={title || "Attachments"} 
      />
    );
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <CircularProgress />
      </Box>
    );
  }

  if (permissionError) {
    return (
      <Box p={3}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button
          variant="contained"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/submissions')}
        >
          Back to Submissions
        </Button>
      </Box>
    );
  }

  if (error) {
    return (
      <Box p={3}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button
          variant="contained"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/submissions')}
        >
          Back to Submissions
        </Button>
      </Box>
    );
  }
  
  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
          sx={{ mr: 2 }}
        >
          Back
        </Button>
        <Typography variant="h4">
          Submission Review
        </Typography>
      </Box>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
      )}
      
      {success && (
        <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>
      )}
      
      {submission && (
        <>
          <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>Submission Details</Typography>
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 3 }}>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">Project</Typography>
                <Typography variant="body1">{submission.project?.title || 'No project information'}</Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="text.secondary">Group</Typography>
                <Typography variant="body1">{submission.group?.name || 'No group information'}</Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="text.secondary">Guide</Typography>
                <Typography variant="body1">{submission.group?.guide?.name || 'No guide assigned'}</Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="text.secondary">Submitted By</Typography>
                <Typography variant="body1">{submission.submittedBy?.name || 'Unknown'}</Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="text.secondary">Submission Date</Typography>
                <Typography variant="body1">{formatDate(submission.submissionDate || submission.createdAt)}</Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="text.secondary">Status</Typography>
                <Typography variant="body1">
                  <Chip
                    label={submission.status}
                    color={
                      submission.status === 'approved' ? 'success' : 
                      submission.status === 'changes_requested' ? 'error' : 
                      submission.status === 'resubmitted' ? 'info' :
                      'warning'
                    }
                    size="small"
                    sx={{ mr: 1 }}
                  />
                </Typography>
              </Box>
              
              {/* Guide Verification Status */}
              {submission.requireGuideVerification && (
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">Guide Verification</Typography>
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
                  
                  {submission.guideVerification?.feedback && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1, ml: 1 }}>
                      Feedback: {submission.guideVerification.feedback}
                    </Typography>
                  )}
                </Box>
              )}
              
              {/* Coordinator Verification Status */}
              {submission.requireGuideVerification && submission.coordinatorVerification && (
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">Coordinator Verification</Typography>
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
                  
                  {submission.coordinatorVerification?.feedback && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1, ml: 1 }}>
                      Feedback: {submission.coordinatorVerification.feedback}
                    </Typography>
                  )}
                  
                  {/* Show coordinator attachments if any */}
                  {submission.coordinatorVerification?.attachments && submission.coordinatorVerification.attachments.length > 0 && (
                    <Box sx={{ mt: 2, ml: 1 }}>
                      <FileAttachmentList 
                        attachments={submission.coordinatorVerification.attachments} 
                        title="Coordinator Attachments" 
                      />
                    </Box>
                  )}
                </Box>
              )}
            </Box>
            
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>Description</Typography>
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', mb: 2 }}>
              {submission.description || 'No description provided'}
            </Typography>
            
            {/* Render task attachments */}
            {renderAttachments(submission.attachments, "Task Attachments")}
          </Paper>
          
          {/* Render student response section if it exists */}
          {submission.studentResponse && (
            <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                Student Response
              </Typography>
              
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <PersonIcon sx={{ mr: 1 }} />
                <Typography variant="body2">
                  Submitted by: {submission.studentResponse.submittedBy?.name || 'Student'}
                </Typography>
                <Box sx={{ mx: 2 }}>•</Box>
                <CalendarTodayIcon sx={{ mr: 1 }} />
                <Typography variant="body2">
                  Date: {formatDate(submission.studentResponse.createdAt)}
                </Typography>
              </Box>
              
              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', mb: 2 }}>
                {submission.studentResponse.text || 'No text response provided'}
              </Typography>
              
              {/* Render student attachments */}
              {renderAttachments(submission.studentResponse.attachments, "Student Attachments")}
            </Paper>
          )}
          
          {/* Previous Feedback Section */}
          {submission.feedback && submission.feedback.content && (
            <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                Existing Feedback
              </Typography>
              
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <PersonIcon sx={{ mr: 1 }} />
                <Typography variant="body2">
                  From: {submission.feedback.providedBy?.name || 'Reviewer'}
                </Typography>
                <Box sx={{ mx: 2 }}>•</Box>
                <CalendarTodayIcon sx={{ mr: 1 }} />
                <Typography variant="body2">
                  Date: {formatDate(submission.feedback.dateProvided)}
                </Typography>
              </Box>
              
              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', mb: 2 }}>
                {submission.feedback.content}
              </Typography>
              
              {/* Display feedback attachments if present */}
              {submission.feedback.attachments && submission.feedback.attachments.length > 0 && (
                <FileAttachmentList 
                  attachments={submission.feedback.attachments} 
                  title="Feedback Attachments" 
                />
              )}
            </Paper>
          )}
          
          {/* Feedback Section */}
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              <FeedbackIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
              Provide Feedback
            </Typography>
            
            <TextField
              multiline
              rows={4}
              fullWidth
              label="Feedback"
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Enter your feedback for the students here..."
              variant="outlined"
              margin="normal"
              disabled={submittingFeedback}
            />
            
            {/* File attachment section */}
            <Box sx={{ mt: 3 }}>
              <Typography variant="subtitle1" gutterBottom>
                <AttachFileIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Attachments
              </Typography>
              
              <input
                accept="*/*"
                style={{ display: 'none' }}
                id="feedback-file-button"
                type="file"
                multiple
                onChange={handleFileChange}
                disabled={submittingFeedback}
              />
              <label htmlFor="feedback-file-button">
                <Button
                  variant="outlined"
                  component="span"
                  startIcon={<CloudUploadIcon />}
                  disabled={submittingFeedback}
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
                        <IconButton 
                          edge="end" 
                          aria-label="delete" 
                          onClick={() => handleRemoveFile(index)}
                          disabled={submittingFeedback}
                        >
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
            
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                variant="contained"
                color="error"
                startIcon={<CancelIcon />}
                onClick={() => handleSubmitFeedback('changes_requested')}
                sx={{ mr: 2 }}
                disabled={submittingFeedback}
              >
                Suggest Changes
              </Button>
              
              <Button
                variant="contained"
                color="success"
                startIcon={<CheckCircleIcon />}
                onClick={() => handleSubmitFeedback('approved')}
                disabled={submittingFeedback}
              >
                Approve Submission
              </Button>
            </Box>
            
            {submittingFeedback && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                <CircularProgress size={24} />
              </Box>
            )}
          </Paper>
        </>
      )}
      {currentDebugFile && (
        <>
          <Collapse in={!!currentDebugFile}>
            <DebugFileAccess 
              fileUrl={formatFileUrl(currentDebugFile)} 
              originalFile={currentDebugFile} 
            />
          </Collapse>
          <FileAccessTest fileUrl={currentDebugFile.url} />
        </>
      )}
    </Box>
  );
};

export default GuideSubmissionView; 