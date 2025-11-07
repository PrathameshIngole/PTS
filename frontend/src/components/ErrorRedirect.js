import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Paper, Button, CircularProgress } from '@mui/material';
import ErrorIcon from '@mui/icons-material/Error';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

/**
 * Error Redirect Component
 * Shows an error message and automatically redirects after a delay
 */
const ErrorRedirect = ({ 
  message = 'An error occurred',
  redirectPath = '/',
  redirectDelay = 3,
  showBackButton = true
}) => {
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(redirectDelay);
  
  // Countdown and auto-redirect
  useEffect(() => {
    if (countdown <= 0) {
      navigate(redirectPath);
      return;
    }
    
    const timer = setTimeout(() => {
      setCountdown(countdown - 1);
    }, 1000);
    
    return () => clearTimeout(timer);
  }, [countdown, navigate, redirectPath]);
  
  return (
    <Box sx={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '70vh' 
    }}>
      <Paper 
        elevation={3} 
        sx={{ 
          p: 4, 
          maxWidth: 500, 
          textAlign: 'center',
          borderLeft: '5px solid #f44336'
        }}
      >
        <ErrorIcon color="error" sx={{ fontSize: 60, mb: 2 }} />
        
        <Typography variant="h5" gutterBottom>
          {message}
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 3 }}>
          You will be redirected in {countdown} seconds...
        </Typography>
        
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', mb: 2 }}>
          <CircularProgress 
            variant="determinate" 
            value={(countdown / redirectDelay) * 100} 
            size={40}
            thickness={4}
          />
        </Box>
        
        {showBackButton && (
          <Button
            variant="contained"
            color="primary"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate(redirectPath)}
          >
            Go Back Now
          </Button>
        )}
      </Paper>
    </Box>
  );
};

export default ErrorRedirect; 