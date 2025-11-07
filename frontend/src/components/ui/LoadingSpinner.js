import React from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';

const LoadingSpinner = ({ message = 'Loading...' }) => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '70vh',
      }}
    >
      <CircularProgress size={60} thickness={4} />
      {message && (
        <Typography variant="h6" color="text.secondary" sx={{ mt: 3 }}>
          {message}
        </Typography>
      )}
    </Box>
  );
};

export default LoadingSpinner; 