import React from 'react';
import { Container, Typography, Box, Paper } from '@mui/material';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import BroadcastModal from '../../components/chat/BroadcastModal';
import { selectCurrentUser } from '../../redux/slices/authSlice';

const BroadcastPage = () => {
  const user = useSelector(selectCurrentUser);
  
  // Check if user has the required roles (guide or coordinator)
  const hasAccess = user && (user.role === 'guide' || user.role === 'coordinator' || user.role === 'admin');
  
  if (!hasAccess) {
    return <Navigate to="/unauthorized" />;
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 3, borderRadius: 2 }}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h4" gutterBottom>
            Broadcast Center
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Send important messages to all groups under your supervision
          </Typography>
        </Box>
        
        <BroadcastModal fullWidth />
      </Paper>
    </Container>
  );
};

export default BroadcastPage; 