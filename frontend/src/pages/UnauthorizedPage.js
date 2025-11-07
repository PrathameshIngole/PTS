import React from 'react';
import { Box, Typography, Button, Container, Paper } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';
import BlockIcon from '@mui/icons-material/Block';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../redux/slices/authSlice';

const UnauthorizedPage = () => {
  const user = useSelector(selectCurrentUser);
  const location = useLocation();
  const allowedRoles = location.state?.allowedRoles || [];
  
  // Format allowed roles for display
  const formatRoles = (roles) => {
    if (Array.isArray(roles)) {
      if (roles.length === 0) return '';
      if (roles.length === 1) return roles[0];
      return roles.slice(0, -1).join(', ') + ' or ' + roles[roles.length - 1];
    }
    return roles;
  };
  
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
        <BlockIcon color="error" sx={{ fontSize: 100, mb: 2 }} />
        
        <Typography variant="h3" component="h1" gutterBottom>
          Access Denied
        </Typography>
        
        <Typography variant="h6" color="textSecondary" paragraph>
          You don't have permission to access this page.
        </Typography>
        
        <Typography variant="body1" color="textSecondary" paragraph>
          This area is restricted to users with different permissions than your current role: 
          <strong>{user?.role || 'unknown'}</strong>.
          {allowedRoles.length > 0 && (
            <>
              <br />
              <br />
              This page requires one of the following roles: <strong>{formatRoles(allowedRoles)}</strong>.
            </>
          )}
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
          
          {user?.role === 'student' && (
            <Button
              component={Link}
              to="/groups"
              variant="outlined"
              color="primary"
              size="large"
              sx={{ mr: 2 }}
            >
              View Groups
            </Button>
          )}
          
          {!user && (
            <Button
              component={Link}
              to="/login"
              variant="outlined"
              color="primary"
              size="large"
            >
              Sign In
            </Button>
          )}
        </Box>
      </Paper>
    </Container>
  );
};

export default UnauthorizedPage; 