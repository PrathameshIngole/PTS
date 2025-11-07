import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Card, 
  CardContent, 
  CardActions, 
  Button, 
  Grid, 
  Divider, 
  TextField, 
  CircularProgress, 
  Alert, 
  List, 
  ListItem, 
  ListItemText, 
  ListItemIcon,
  Paper,
  Chip,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import api from '../../services/api';

const GuideVerificationView = () => {
  const { id } = useParams();
  const user = useSelector(selectCurrentUser);
  const navigate = useNavigate();
  
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('approved');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  
  // Fetch submission details
  useEffect(() => {
    const fetchSubmission = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/submissions/${id}`);
        setSubmission(response.data.data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching submission:', err);
        setError('Failed to load submission. Please try again.');
        setLoading(false);
      }
    };
    
    if (id) {
      fetchSubmission();
    }
  }, [id]);
  
  // Check if user is authorized to verify
  const isAuthorizedToVerify = () => {
    if (!user || user.role !== 'guide' || !submission || !submission.group) {
      return false;
    }
    
    // Check if user is guide for this group
    const groupGuideId = submission.group.guide?._id || submission.group.guide;
    return user._id === groupGuideId;
  };
  
  // Handle form changes
  const handleStatusChange = (e) => {
    setVerificationStatus(e.target.value);
  };
  
  const handleFeedbackChange = (e) => {
    setFeedback(e.target.value);
  };
  
  // Submit verification
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form
    if (verificationStatus === 'rejected' && !feedback.trim()) {
      setError('Please provide feedback when rejecting a submission.');
      return;
    }
    
    try {
      setSubmitting(true);
      await api.post(`/submissions/${id}/verify`, {
        status: verificationStatus,
        feedback
      });
      
      setSuccess(true);
      setSubmitting(false);
      
      // Navigate back after a delay
      setTimeout(() => {
        navigate('/submissions');
      }, 2000);
    } catch (err) {
      console.error('Error submitting verification:', err);
      setError(err.response?.data?.message || 'Failed to submit verification. Please try again.');
      setSubmitting(false);
    }
  };
  
  // Open file
  const handleFileOpen = (file) => {
    const fileUrl = file.url || `/api/uploads/${file.path?.split('/').pop()}`;
    window.open(fileUrl, '_blank');
  };
  
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
        <CircularProgress />
      </Box>
    );
  }
  
  if (error && !submission) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }
  
  if (!submission) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">Submission not found</Alert>
      </Box>
    );
  }
  
  // Check if user is authorized
  if (!isAuthorizedToVerify()) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          You are not authorized to verify this submission. Only the assigned guide can verify.
        </Alert>
      </Box>
    );
  }
  
  // Check if submission requires verification
  if (!submission.requireGuideVerification) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="info">
          This submission does not require guide verification.
        </Alert>
      </Box>
    );
  }
  
  // Check if already verified
  if (submission.guideVerification && submission.guideVerification.status !== 'pending') {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="info">
          This submission has already been verified with status: {submission.guideVerification.status}.
        </Alert>
      </Box>
    );
  }
  
  return (
    <Box sx={{ p: 3 }}>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h5" gutterBottom>
          Verify Submission
        </Typography>
        
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6">{submission.title}</Typography>
          <Typography variant="body2" color="text.secondary">
            {submission.project?.title} | Group: {submission.group?.name}
          </Typography>
        </Box>
        
        <Divider sx={{ mb: 3 }} />
        
        <Typography variant="subtitle1" gutterBottom>
          Submission Description
        </Typography>
        <Typography variant="body1" sx={{ mb: 3 }}>
          {submission.description}
        </Typography>
        
        {submission.attachments && submission.attachments.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" gutterBottom>
              Attachments
            </Typography>
            <List dense>
              {submission.attachments.map((file, index) => (
                <ListItem 
                  button 
                  key={index} 
                  onClick={() => handleFileOpen(file)}
                >
                  <ListItemIcon>
                    <AttachFileIcon />
                  </ListItemIcon>
                  <ListItemText primary={file.name} />
                </ListItem>
              ))}
            </List>
          </Box>
        )}
        
        <Divider sx={{ mb: 3 }} />
        
        {success ? (
          <Alert severity="success" sx={{ mb: 3 }}>
            Verification submitted successfully! Redirecting...
          </Alert>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}
            
            <FormControl component="fieldset" sx={{ mb: 3 }}>
              <FormLabel component="legend">Verification Status</FormLabel>
              <RadioGroup
                row
                value={verificationStatus}
                onChange={handleStatusChange}
              >
                <FormControlLabel 
                  value="approved" 
                  control={<Radio color="success" />} 
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <CheckCircleIcon color="success" sx={{ mr: 1 }} />
                      Approve
                    </Box>
                  }
                />
                <FormControlLabel 
                  value="rejected" 
                  control={<Radio color="error" />} 
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <CancelIcon color="error" sx={{ mr: 1 }} />
                      Reject
                    </Box>
                  }
                />
              </RadioGroup>
            </FormControl>
            
            <TextField
              fullWidth
              label="Feedback"
              multiline
              rows={4}
              value={feedback}
              onChange={handleFeedbackChange}
              error={verificationStatus === 'rejected' && !feedback.trim()}
              helperText={verificationStatus === 'rejected' && !feedback.trim() ? 'Feedback is required when rejecting' : ''}
              sx={{ mb: 3 }}
            />
            
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                type="button"
                variant="outlined"
                onClick={() => navigate('/submissions')}
                sx={{ mr: 2 }}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                color={verificationStatus === 'approved' ? 'success' : 'error'}
                disabled={submitting}
              >
                {submitting ? (
                  <CircularProgress size={24} />
                ) : (
                  verificationStatus === 'approved' ? 'Submit Approval' : 'Submit Rejection'
                )}
              </Button>
            </Box>
          </form>
        )}
      </Paper>
    </Box>
  );
};

export default GuideVerificationView; 