import React from 'react';
import { Box, Typography, Button, Container, Paper } from '@mui/material';
import { Link } from 'react-router-dom';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

const NotFound = () => {
  return (
    <Container component="main" maxWidth="md">
      <Paper 
        elevation={3} 
        sx={{ 
          marginTop: 8, 
          p: 5, 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center',
          textAlign: 'center'
        }}
      >
        <ErrorOutlineIcon color="error" sx={{ fontSize: 100, mb: 2 }} />
        
        <Typography variant="h3" component="h1" gutterBottom>
          404 - Page Not Found
        </Typography>
        
        <Typography variant="h6" color="textSecondary" paragraph>
          Oops! The page you are looking for doesn't exist.
        </Typography>
        
        <Typography variant="body1" color="textSecondary" paragraph>
          The page might have been moved, deleted, or never existed in the first place.
        </Typography>
        
        <Box sx={{ mt: 3 }}>
          <Button
            component={Link}
            to="/dashboard"
            variant="contained"
            color="primary"
            size="large"
            sx={{ mr: 2 }}
          >
            Go to Dashboard
          </Button>
          
          <Button
            component={Link}
            to="/"
            variant="outlined"
            color="primary"
            size="large"
          >
            Go to Home
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default NotFound; 