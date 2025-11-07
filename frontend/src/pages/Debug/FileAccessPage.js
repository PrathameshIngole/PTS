import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
  Divider,
  Alert,
  Container,
  Card,
  CardContent,
  IconButton
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

const FileAccessPage = () => {
  const [fileUrl, setFileUrl] = useState('');
  const [debugInfo, setDebugInfo] = useState(null);
  const [error, setError] = useState(null);

  const handleFileUrlChange = (e) => {
    setFileUrl(e.target.value);
    setError(null);
  };

  const testFileAccess = () => {
    if (!fileUrl) {
      setError('Please enter a file URL');
      return;
    }

    try {
      // Clean up the file path
      let cleanPath = fileUrl;
      
      // Try to standardize the path
      if (cleanPath.includes('/uploads/')) {
        cleanPath = cleanPath.substring(cleanPath.indexOf('/uploads/') + 9);
      } else if (cleanPath.includes('/api/uploads/')) {
        cleanPath = cleanPath.substring(cleanPath.indexOf('/api/uploads/') + 13);
      }
      
      // Remove leading slashes
      cleanPath = cleanPath.replace(/^\/+/, '');
      
      // Generate test URLs
      const testUrls = [
        { label: 'Direct URL', url: `${window.location.origin}/uploads/${cleanPath}` },
        { label: 'API URL', url: `${window.location.origin}/api/uploads/${cleanPath}` },
        { label: 'Relative URL', url: `/uploads/${cleanPath}` },
        { label: 'API Relative URL', url: `/api/uploads/${cleanPath}` }
      ];

      setDebugInfo({
        originalUrl: fileUrl,
        cleanPath,
        testUrls
      });
    } catch (err) {
      setError(`Error processing URL: ${err.message}`);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
      .then(() => {
        console.log('URL copied to clipboard');
      })
      .catch(err => {
        console.error('Failed to copy URL:', err);
      });
  };

  const openUrl = (url) => {
    window.open(url, '_blank');
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ py: 4 }}>
        <Typography variant="h4" gutterBottom>
          File Access Debug Tool
        </Typography>
        
        <Alert severity="info" sx={{ mb: 3 }}>
          This tool helps diagnose file access issues by generating different URL formats 
          for your attachments. Enter a file URL or path to test.
        </Alert>
        
        <Paper sx={{ p: 3, mb: 4 }}>
          <Typography variant="h6" gutterBottom>
            Test File URL
          </Typography>
          
          <Box sx={{ display: 'flex', mb: 2 }}>
            <TextField
              fullWidth
              label="File URL or Path"
              placeholder="e.g. /uploads/images/file.jpg or /api/uploads/documents/document.pdf"
              value={fileUrl}
              onChange={handleFileUrlChange}
              sx={{ mr: 2 }}
            />
            <Button 
              variant="contained" 
              onClick={testFileAccess}
              disabled={!fileUrl}
            >
              Test
            </Button>
          </Box>
          
          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
        </Paper>
        
        {debugInfo && (
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Test Results
            </Typography>
            
            <Card sx={{ mb: 3, bgcolor: '#f8f9fa' }}>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  Original URL
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {debugInfo.originalUrl}
                </Typography>
                
                <Typography variant="subtitle1" sx={{ mt: 2 }} gutterBottom>
                  Cleaned Path
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {debugInfo.cleanPath}
                </Typography>
              </CardContent>
            </Card>
            
            <Typography variant="subtitle1" gutterBottom>
              Try these URLs:
            </Typography>
            
            <List>
              {debugInfo.testUrls.map((testUrl, index) => (
                <React.Fragment key={index}>
                  <ListItem>
                    <ListItemText
                      primary={testUrl.label}
                      secondary={testUrl.url}
                      secondaryTypographyProps={{ 
                        sx: { 
                          wordBreak: 'break-all',
                          fontFamily: 'monospace', 
                          fontSize: '0.85rem' 
                        } 
                      }}
                    />
                    <IconButton 
                      size="small" 
                      color="primary"
                      onClick={() => copyToClipboard(testUrl.url)}
                      sx={{ ml: 1 }}
                    >
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                    <IconButton 
                      size="small" 
                      color="primary"
                      onClick={() => openUrl(testUrl.url)}
                      sx={{ ml: 1 }}
                    >
                      <OpenInNewIcon fontSize="small" />
                    </IconButton>
                  </ListItem>
                  {index < debugInfo.testUrls.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
            
            <Alert severity="info" sx={{ mt: 3 }}>
              <Typography variant="body2">
                <strong>Troubleshooting Tips:</strong>
              </Typography>
              <Box component="ul" sx={{ pl: 2, mb: 0 }}>
                <li>Check that your backend server is running</li>
                <li>Verify the file exists in your uploads directory</li>
                <li>Check your browser's network tab for errors</li>
                <li>Try different URL formats above to see which works</li>
              </Box>
            </Alert>
          </Paper>
        )}
      </Box>
    </Container>
  );
};

export default FileAccessPage; 