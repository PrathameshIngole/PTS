import React, { useState } from 'react';
import { 
  Button, 
  Box, 
  TextField, 
  Typography, 
  Paper, 
  List, 
  ListItem, 
  ListItemText, 
  Link, 
  Divider, 
  Alert
} from '@mui/material';

/**
 * Simple component to test file access with various URL formats
 */
const FileAccessTest = ({ fileUrl }) => {
  const [url, setUrl] = useState(fileUrl || '');

  // Generate different URL variations to test
  const getTestUrls = (inputUrl) => {
    if (!inputUrl) return [];

    // Extract the relative path
    let relativePath = inputUrl;
    
    // Remove common prefixes
    if (relativePath.startsWith('/api/uploads/')) {
      relativePath = relativePath.replace('/api/uploads/', '');
    } else if (relativePath.startsWith('/uploads/')) {
      relativePath = relativePath.replace('/uploads/', '');
    } else if (relativePath.startsWith('/api/')) {
      relativePath = relativePath.replace('/api/', '');
    }

    return [
      { label: 'Original URL', url: inputUrl },
      { label: 'Direct uploads path', url: `/uploads/${relativePath}` },
      { label: 'API uploads path', url: `/api/uploads/${relativePath}` },
      { label: 'Full API URL', url: `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/uploads/${relativePath}` },
      { label: 'Full API+API URL', url: `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/uploads/${relativePath}` },
    ];
  };

  return (
    <Paper sx={{ p: 2, m: 2 }}>
      <Typography variant="h6" gutterBottom>
        File Access Test Tool
      </Typography>
      
      <Alert severity="info" sx={{ mb: 2 }}>
        Use this tool to test different URL formats for accessing uploaded files.
      </Alert>
      
      <Box sx={{ display: 'flex', mb: 2 }}>
        <TextField
          fullWidth
          label="File URL"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          size="small"
          sx={{ mr: 1 }}
        />
      </Box>
      
      <Typography variant="subtitle1" gutterBottom>
        Test these URLs:
      </Typography>
      
      <List>
        {getTestUrls(url).map((testUrl, index) => (
          <React.Fragment key={index}>
            <ListItem>
              <ListItemText 
                primary={testUrl.label}
                secondary={testUrl.url}
              />
              <Button
                component={Link}
                href={testUrl.url}
                target="_blank"
                variant="outlined"
                size="small"
              >
                Test
              </Button>
            </ListItem>
            {index < getTestUrls(url).length - 1 && <Divider />}
          </React.Fragment>
        ))}
      </List>
      
      <Box sx={{ mt: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Debug Info:
        </Typography>
        <Typography variant="body2">
          API URL: {process.env.REACT_APP_API_URL || 'http://localhost:5000'}
        </Typography>
      </Box>
    </Paper>
  );
};

export default FileAccessTest; 