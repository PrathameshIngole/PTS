import React, { useState } from 'react';
import { Box, Button, TextField, Typography, Paper, Alert, CircularProgress, Link } from '@mui/material';
import api from '../services/api';

/**
 * Utility component for debugging file access issues
 * This helps diagnose URL construction and file access problems
 */
const DebugFileAccess = ({ fileUrl, originalFile }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [manualUrl, setManualUrl] = useState(fileUrl || '');

  const checkFile = async (url) => {
    setLoading(true);
    setError(null);
    setResult(null);
    
    try {
      // Extract the filepath from the URL
      let filepath = url;
      
      // Remove API prefix if present
      if (filepath.startsWith('/api/uploads/')) {
        filepath = filepath.replace('/api/uploads/', '');
      } else if (filepath.startsWith('/uploads/')) {
        filepath = filepath.replace('/uploads/', '');
      }
      
      // Check the file via API
      const response = await api.get(`/api/uploads/check-file?filepath=${encodeURIComponent(filepath)}`);
      setResult(response.data);
    } catch (err) {
      console.error('Error checking file:', err);
      setError(err.response?.data?.message || err.message || 'Error checking file');
    } finally {
      setLoading(false);
    }
  };

  const getUrlVariations = (url) => {
    if (!url) return [];
    
    const baseUrl = process.env.REACT_APP_API_URL || '';
    const variations = [];
    
    // Direct URL as provided
    variations.push({ 
      label: 'Original URL', 
      url: url 
    });
    
    if (url.startsWith('/')) {
      // With API prefix
      variations.push({ 
        label: 'With API prefix', 
        url: `/api${url}` 
      });
      
      // Direct upload URL
      if (!url.includes('/uploads/')) {
        variations.push({
          label: 'Direct uploads path',
          url: `/uploads${url}`
        });
      }
      
      // Try with uploads prefix variations
      if (!url.startsWith('/uploads/')) {
        variations.push({
          label: 'With uploads prefix',
          url: `/uploads${url}`
        });
      }
      
      // With base URL
      if (baseUrl) {
        variations.push({ 
          label: 'With base URL', 
          url: `${baseUrl}${url}` 
        });
        
        // With base URL and API prefix
        variations.push({ 
          label: 'With base URL and API prefix', 
          url: `${baseUrl}/api${url}` 
        });
        
        // With base URL and uploads prefix
        variations.push({ 
          label: 'With base URL and uploads prefix', 
          url: `${baseUrl}/uploads${url.replace(/^\/uploads/, '')}` 
        });
      }
    }
    
    return variations;
  };

  return (
    <Paper sx={{ p: 2, mt: 2, mb: 2 }}>
      <Typography variant="h6" gutterBottom>
        File Access Debugger
      </Typography>
      
      {originalFile && (
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2">Original File Info:</Typography>
          <pre style={{ overflow: 'auto', maxHeight: '200px' }}>
            {JSON.stringify(originalFile, null, 2)}
          </pre>
        </Box>
      )}
      
      <Box sx={{ display: 'flex', mb: 2 }}>
        <TextField
          fullWidth
          label="File URL"
          value={manualUrl}
          onChange={(e) => setManualUrl(e.target.value)}
          variant="outlined"
          size="small"
          sx={{ mr: 1 }}
        />
        <Button 
          variant="contained" 
          onClick={() => checkFile(manualUrl)}
          disabled={loading || !manualUrl}
        >
          Check
        </Button>
      </Box>
      
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
          <CircularProgress size={24} />
        </Box>
      )}
      
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      {result && (
        <Box sx={{ mt: 2 }}>
          <Alert 
            severity={result.success ? "success" : "warning"}
            sx={{ mb: 2 }}
          >
            {result.message}
          </Alert>
          
          {result.success && result.data.isFile && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                Access URLs:
              </Typography>
              <Box component="ul" sx={{ pl: 2 }}>
                {Object.entries(result.data.accessUrls).map(([key, url]) => (
                  <li key={key}>
                    <Typography variant="body2">
                      <strong>{key}:</strong> 
                      <Link 
                        href={url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        sx={{ ml: 1 }}
                      >
                        {url}
                      </Link>
                    </Typography>
                  </li>
                ))}
              </Box>
            </Box>
          )}
          
          <Typography variant="subtitle2" gutterBottom>
            Debug Information:
          </Typography>
          <pre style={{ overflow: 'auto', maxHeight: '300px' }}>
            {JSON.stringify(result.data, null, 2)}
          </pre>
        </Box>
      )}
      
      {fileUrl && (
        <Box sx={{ mt: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            URL Variations to Try:
          </Typography>
          <Box component="ul" sx={{ pl: 2 }}>
            {getUrlVariations(fileUrl).map((variation, index) => (
              <li key={index}>
                <Typography variant="body2">
                  <strong>{variation.label}:</strong> 
                  <Link 
                    href={variation.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    sx={{ ml: 1 }}
                    onClick={(e) => {
                      // Don't prevent default - let it open in a new tab
                      // But also check the URL via the API
                      setManualUrl(variation.url);
                      checkFile(variation.url);
                    }}
                  >
                    {variation.url}
                  </Link>
                </Typography>
              </li>
            ))}
          </Box>
        </Box>
      )}
    </Paper>
  );
};

export default DebugFileAccess; 