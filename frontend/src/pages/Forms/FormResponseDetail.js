import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Button,
  CircularProgress,
  Alert,
  Divider,
  Grid,
  Chip,
  List,
  ListItem,
  ListItemIcon,
  ListItemText
} from '@mui/material';
import api from '../../services/api';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonIcon from '@mui/icons-material/Person';
import SchoolIcon from '@mui/icons-material/School';
import DomainIcon from '@mui/icons-material/Domain';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import FileAttachmentList from '../../components/FileAttachmentList';

const FormResponseDetail = () => {
  const { formId, responseId } = useParams();
  const navigate = useNavigate();
  
  const [response, setResponse] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch the form response
        const responseData = await api.get(`/forms/${formId}/responses/${responseId}`);
        setResponse(responseData.data.data);
        
        // Fetch the form details
        const formData = await api.get(`/forms/${formId}`);
        setForm(formData.data.data);
        
        setLoading(false);
      } catch (err) {
        console.error('Error fetching form response:', err);
        setError(err.response?.data?.message || 'Failed to load response data');
        setLoading(false);
      }
    };
    
    fetchData();
  }, [formId, responseId]);
  
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString();
  };
  
  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <CircularProgress />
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
          onClick={() => navigate(`/forms/${formId}/responses`)}
        >
          Back to Responses
        </Button>
      </Box>
    );
  }
  
  return (
    <Box p={3}>
      <Box display="flex" alignItems="center" mb={3}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/forms/${formId}/responses`)}
          sx={{ mr: 2 }}
        >
          Back
        </Button>
        <Typography variant="h5">
          {form?.title || 'Form Response'}
        </Typography>
      </Box>
      
      {response && (
        <>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>Student Information</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Box display="flex" alignItems="center" mb={1}>
                  <PersonIcon sx={{ mr: 1 }} />
                  <Typography variant="subtitle2">Name:</Typography>
                  <Typography variant="body1" sx={{ ml: 1 }}>
                    {response.student?.name || 'N/A'}
                  </Typography>
                </Box>
                
                <Box display="flex" alignItems="center" mb={1}>
                  <SchoolIcon sx={{ mr: 1 }} />
                  <Typography variant="subtitle2">Roll Number:</Typography>
                  <Typography variant="body1" sx={{ ml: 1 }}>
                    {response.student?.rollNumber || 'N/A'}
                  </Typography>
                </Box>
                
                <Box display="flex" alignItems="center" mb={1}>
                  <DomainIcon sx={{ mr: 1 }} />
                  <Typography variant="subtitle2">Department:</Typography>
                  <Typography variant="body1" sx={{ ml: 1 }}>
                    {response.student?.department || 'N/A'}
                  </Typography>
                </Box>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Box display="flex" alignItems="center" mb={1}>
                  <CalendarTodayIcon sx={{ mr: 1 }} />
                  <Typography variant="subtitle2">Submitted:</Typography>
                  <Typography variant="body1" sx={{ ml: 1 }}>
                    {formatDate(response.submittedAt)}
                  </Typography>
                </Box>
                
                <Box display="flex" alignItems="center" mb={1}>
                  <Typography variant="subtitle2">Status:</Typography>
                  <Chip 
                    label={response.status} 
                    color={
                      response.status === 'approved' ? 'success' : 
                      response.status === 'rejected' ? 'error' : 
                      'default'
                    }
                    size="small"
                    sx={{ ml: 1 }}
                  />
                </Box>
                
                <Box display="flex" alignItems="center" mb={1}>
                  <Typography variant="subtitle2">Group Leader:</Typography>
                  <Chip 
                    label={response.isGroupLeader ? 'Yes' : 'No'} 
                    color={response.isGroupLeader ? 'primary' : 'default'}
                    size="small"
                    sx={{ ml: 1 }}
                  />
                </Box>
              </Grid>
            </Grid>
          </Paper>
          
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>Response Details</Typography>
            
            <Box mb={2}>
              <Typography variant="subtitle2" gutterBottom>Preferred Domain:</Typography>
              <Typography variant="body1">
                {response.preferredDomain || 'No preference specified'}
              </Typography>
            </Box>
            
            {response.projectName && (
              <Box mb={2}>
                <Typography variant="subtitle2" gutterBottom>Project Name:</Typography>
                <Typography variant="body1">
                  {response.projectName}
                </Typography>
              </Box>
            )}
            
            {response.projectDescription && (
              <Box mb={2}>
                <Typography variant="subtitle2" gutterBottom>Project Description:</Typography>
                <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                  {response.projectDescription}
                </Typography>
              </Box>
            )}
            
            {response.additionalInfo && (
              <Box mb={2}>
                <Typography variant="subtitle2" gutterBottom>Additional Information:</Typography>
                <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                  {response.additionalInfo}
                </Typography>
              </Box>
            )}
            
            {response.isGroupLeader && response.parsedTeamMembers && response.parsedTeamMembers.length > 0 && (
              <Box mb={2}>
                <Typography variant="subtitle2" gutterBottom>Team Members:</Typography>
                <List dense>
                  {response.parsedTeamMembers.map((member, index) => (
                    <ListItem key={index}>
                      <ListItemIcon>
                        <PersonIcon />
                      </ListItemIcon>
                      <ListItemText 
                        primary={member.name} 
                        secondary={member.email || 'No email provided'} 
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}
            
            {/* Display attachments if there are any */}
            {response.attachments && response.attachments.length > 0 && (
              <Box mt={3}>
                <Divider sx={{ mb: 2 }} />
                <FileAttachmentList 
                  attachments={response.attachments} 
                  title="Form Attachments" 
                />
              </Box>
            )}
          </Paper>
        </>
      )}
    </Box>
  );
};

export default FormResponseDetail; 