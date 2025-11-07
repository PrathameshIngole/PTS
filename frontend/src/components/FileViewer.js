import React, { useState, useEffect, useMemo } from 'react';
import { Box, Typography, Paper, CircularProgress, Button } from '@mui/material';
import { styled } from '@mui/material/styles';
import { getFileUrl } from '../services/api';
import DownloadIcon from '@mui/icons-material/Download';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ImageIcon from '@mui/icons-material/Image';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import DescriptionIcon from '@mui/icons-material/Description';
import GetAppIcon from '@mui/icons-material/GetApp';

const ViewerContainer = styled(Paper)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  height: '100%',
  overflow: 'hidden',
  borderRadius: theme.shape.borderRadius,
  boxShadow: theme.shadows[2],
}));

const FileViewerHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: theme.spacing(1, 2),
  borderBottom: `1px solid ${theme.palette.divider}`,
  backgroundColor: theme.palette.background.default,
}));

const FileViewerContent = styled(Box)(({ theme }) => ({
  flex: 1,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  overflow: 'auto',
  backgroundColor: theme.palette.background.paper,
  padding: theme.spacing(2),
}));

const ImagePreview = ({ src, alt }) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  
  return (
    <Box sx={{ 
      display: 'flex', 
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      width: '100%'
    }}>
      {!loaded && !error && <CircularProgress />}
      {error && (
        <Box sx={{ textAlign: 'center', p: 3 }}>
          <ImageIcon color="error" sx={{ fontSize: 60, mb: 2 }} />
          <Typography color="error">Failed to load image</Typography>
        </Box>
      )}
      <img 
        src={src} 
        alt={alt}
        style={{ 
  maxWidth: '100%',
  maxHeight: '100%',
  objectFit: 'contain',
          display: loaded && !error ? 'block' : 'none'
        }}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setError(true);
          setLoaded(true);
        }}
      />
    </Box>
  );
};

const FileViewer = ({ fileId, filename, mimetype }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [debugInfo, setDebugInfo] = useState({});
  
  // Determine if the file is an image
  const isImage = useMemo(() => {
    return mimetype?.startsWith('image/') || 
           (filename && /\.(jpg|jpeg|png|gif|bmp|webp)$/i.test(filename));
  }, [mimetype, filename]);
  
  // Determine if the file is a PDF
  const isPdf = useMemo(() => {
    return mimetype === 'application/pdf' || 
           (filename && /\.pdf$/i.test(filename));
  }, [mimetype, filename]);
  
  useEffect(() => {
    try {
      // Reset state
    setLoading(true);
      setError(null);
      setDebugInfo({});
      
      console.log('FileViewer: Rendering with props:', { fileId, filename, mimetype });
      
      // Generate the file URL
      let url;
      if (typeof fileId === 'object') {
        // If we're passing the whole file object
        url = getFileUrl(fileId);
        
        // If the object has a direct URL already calculated
        if (fileId._directUrl) {
          url = fileId._directUrl;
        }
        
        // Store file info for debugging
        setDebugInfo({
          fileObject: {
            _id: fileId._id || 'not provided',
            originalname: fileId.originalname || fileId.name || 'not provided',
            path: fileId.path || 'not provided',
            filename: fileId.filename || 'not provided',
            mimetype: fileId.mimetype || 'not provided'
          }
        });
      } else {
        // Just the ID was passed
        url = getFileUrl(fileId);
        setDebugInfo({
          fileId: fileId || 'not provided'
        });
      }
      
      console.log('FileViewer: Generated URL for viewing:', url);
      setFileUrl(url);
      
      // Test file URL accessibility
      fetch(url, { method: 'HEAD' })
        .then(response => {
          if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
          }
          setLoading(false);
        })
        .catch(err => {
          console.error('File URL test failed:', err);
          setDebugInfo(prev => ({
            ...prev,
            urlTestError: err.message,
            urlTested: url
          }));
          
          // Try an alternative URL if ID-based path fails
          if (url.includes('/api/uploads/files/')) {
            // Extract just filename from the original URL if possible
            const filename = typeof fileId === 'object' ? 
              (fileId.originalname || fileId.filename || fileId.name) :
              (typeof filename === 'string' ? filename : null);
              
            if (filename) {
              const altUrl = `${window.location.origin}/api/uploads/file/${filename}`;
              console.log('Trying alternative URL:', altUrl);
              setFileUrl(altUrl);
              setDebugInfo(prev => ({
                ...prev,
                alternativeUrl: altUrl
              }));
              
              // No need to check this URL, just try it directly
              setLoading(false);
            } else {
              setError('Unable to access file. File path could not be determined.');
              setLoading(false);
            }
          } else {
            setError('Unable to access file. Please try downloading instead.');
            setLoading(false);
          }
        });
    } catch (err) {
      console.error('Error in FileViewer:', err);
      setError('Failed to generate file URL');
      setLoading(false);
      setDebugInfo(prev => ({
        ...prev,
        error: err.message
      }));
    }
  }, [fileId, filename]);
  
  const handleOpenInNewTab = () => {
    try {
      console.log('Opening file in new tab:', fileUrl);
    window.open(fileUrl, '_blank');
    } catch (err) {
      console.error('Error opening file in new tab:', err);
      setError('Failed to open file');
      
      // Try direct server path as fallback
      if (typeof fileId === 'object' && fileId.path) {
        const directUrl = `${window.location.origin}/uploads/${fileId.path.split(/[\/\\]/).pop()}`;
        console.log('Trying direct URL fallback:', directUrl);
        window.open(directUrl, '_blank');
      }
    }
  };
  
  const handleDownload = () => {
    try {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = filename || 'download';
      link.target = '_blank';
    document.body.appendChild(link);
    link.click();
      setTimeout(() => {
    document.body.removeChild(link);
      }, 100);
    } catch (err) {
      console.error('Error downloading file:', err);
      setError('Failed to download file');
    }
  };
  
  const renderFilePreview = () => {
    if (loading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
          <CircularProgress />
        </Box>
      );
    }
    
    if (error) {
      return (
        <Box sx={{ textAlign: 'center', color: 'error.main', maxWidth: '100%' }}>
          <Typography variant="subtitle1" gutterBottom>
            Error loading file
          </Typography>
          <Typography variant="body2" sx={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {error}
          </Typography>
          <Box sx={{ mt: 2 }}>
          <Button 
            variant="outlined" 
            color="primary" 
            startIcon={<OpenInNewIcon />}
              component="a"
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ mt: 1 }}
          >
              Open directly in new tab
          </Button>
          </Box>
          {debugInfo && Object.keys(debugInfo).length > 0 && (
            <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1, maxWidth: '100%', overflow: 'auto' }}>
              <Typography variant="caption" component="pre" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {JSON.stringify(debugInfo, null, 2)}
              </Typography>
            </Box>
          )}
        </Box>
      );
    }
    
    // Image files
    if (isImage) {
      return <ImagePreview src={fileUrl} alt={filename || "Image"} />;
    }
    
    // PDF files
    if (isPdf) {
      return (
        <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <PictureAsPdfIcon color="error" sx={{ fontSize: 60, mb: 1 }} />
          <Typography variant="body2" gutterBottom sx={{ wordBreak: 'break-word' }}>
            {filename || "PDF Document"}
          </Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<OpenInNewIcon />}
            component="a"
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ mt: 1 }}
          >
            Open PDF
          </Button>
        </Box>
      );
    }
    
    // Default file view
    return (
      <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <InsertDriveFileIcon color="primary" sx={{ fontSize: 60, mb: 1 }} />
        <Typography variant="body2" gutterBottom sx={{ maxWidth: '100%', wordBreak: 'break-word', textAlign: 'center' }}>
          {filename || "Document"}
        </Typography>
          <Button 
            variant="contained" 
            color="primary" 
          startIcon={<GetAppIcon />}
          component="a"
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ mt: 1 }}
          >
          Download File
          </Button>
      </Box>
    );
  };
  
  return (
    <ViewerContainer>
      <FileViewerHeader>
        <Typography variant="subtitle1" noWrap sx={{ maxWidth: '70%' }}>
          {filename || 'File Preview'}
        </Typography>
        <Box>
          <Button
            size="small"
            onClick={handleDownload}
            startIcon={<DownloadIcon />}
          >
            Download
          </Button>
          <Button
            size="small"
            onClick={handleOpenInNewTab}
            startIcon={<OpenInNewIcon />}
          >
            Open
          </Button>
        </Box>
      </FileViewerHeader>
      <FileViewerContent>
        {renderFilePreview()}
      </FileViewerContent>
    </ViewerContainer>
  );
};

export default FileViewer; 