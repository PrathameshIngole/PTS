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
  Divider,
  Chip,
  CircularProgress,
  Alert,
  Snackbar
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser, refresh } from '../../redux/slices/authSlice';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RefreshIcon from '@mui/icons-material/Refresh';
import api from '../../services/api';

const StudentForms = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });
  const [responses, setResponses] = useState({});
  
  useEffect(() => {
    if (user) {
      fetchActiveForms();
    }
  }, [user]);
  
  const fetchActiveForms = async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (!user) {
        console.log('User not found, waiting for user data...');
        setLoading(false);
        return;
      }
      
      // Fetch all active forms for students
      const response = await api.get('/forms/active');
      const activeForms = response.data.data || [];
      
      setForms(activeForms);
      
      // Check if student has already responded to each form
      const responseStatus = {};
      
      for (const form of activeForms) {
        try {
          await api.get(`/forms/${form._id}/responses/me`);
          responseStatus[form._id] = true;
        } catch (err) {
          responseStatus[form._id] = false;
        }
      }
      
      setResponses(responseStatus);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching forms:', err);
      setError('Failed to fetch forms. Please try again.');
      setLoading(false);
    }
  };
  
  const handleFillForm = (formId) => {
    navigate(`/forms/${formId}/student-form`);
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
        fetchActiveForms();
      });
  };
  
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
          Available Forms
        </Typography>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchActiveForms}
        >
          Refresh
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
      
      {forms.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="h6" gutterBottom>
            No forms available
          </Typography>
          <Typography variant="body1" color="text.secondary">
            There are currently no forms available for you to fill out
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
                    {responses[form._id] && (
                      <Chip 
                        icon={<CheckCircleIcon />}
                        label="Completed" 
                        color="success"
                      />
                    )}
                  </Box>
                </CardContent>
                <Divider />
                <CardActions>
                  <Button
                    startIcon={<AssignmentIcon />}
                    variant="contained"
                    color="primary"
                    onClick={() => handleFillForm(form._id)}
                    disabled={responses[form._id]}
                    fullWidth
                  >
                    {responses[form._id] ? 'Already Submitted' : 'Fill Form'}
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
      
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

export default StudentForms; 