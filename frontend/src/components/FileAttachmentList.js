import React, { useState } from 'react';
import { List, ListItem, ListItemIcon, ListItemText, ListItemSecondaryAction, IconButton, Tooltip, Box, Typography, Paper } from '@mui/material';
import { styled } from '@mui/material/styles';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import ImageIcon from '@mui/icons-material/Image';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import DescriptionIcon from '@mui/icons-material/Description';
import VisibilityIcon from '@mui/icons-material/Visibility';
import GetAppIcon from '@mui/icons-material/GetApp';
import FileDisplayDialog from './FileDisplayDialog';
import { getFileById, getFileUrl } from '../services/api';

const AttachmentPaper = styled(Paper)(({ theme }) => ({
  marginTop: theme.spacing(2),
  marginBottom: theme.spacing(2),
  borderRadius: theme.spacing(1),
  overflow: 'hidden',
}));

const FileAttachmentList = ({ attachments, title = "Attachments" }) => {
  const [viewingFile, setViewingFile] = useState(null);
  
  if (!attachments || attachments.length === 0) {
    return null;
  }
  
  const handleViewFile = (file) => {
    // Log the file for debugging
    console.log('Viewing file:', file);
    setViewingFile(file);
    
    // Store the URL in case we need it for direct access
    file._directUrl = getFileUrl(file);
  };
  
  const handleDownloadFile = (file) => {
    try {
      const fileUrl = getFileUrl(file);
      console.log('Downloading file from URL:', fileUrl);
      
      // Open in new window to download
      window.open(fileUrl, '_blank');
    } catch (err) {
      console.error('Error downloading file:', err);
      alert('Error downloading file. Please try again.');
    }
  };
  
  const handleCloseDialog = () => {
    setViewingFile(null);
  };
  
  const getFileIcon = (mimetype) => {
    if (mimetype?.startsWith('image/')) {
      return <ImageIcon color="primary" />;
    } else if (mimetype === 'application/pdf') {
      return <PictureAsPdfIcon color="primary" />;
    } else if (mimetype?.includes('text') || mimetype?.includes('document')) {
      return <DescriptionIcon color="primary" />;
    } else {
      return <InsertDriveFileIcon color="primary" />;
    }
  };
  
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };
  
  return (
    <div>
      <List dense>
          {attachments.map((file, index) => (
          <ListItem 
            key={index}
            divider={index < attachments.length - 1}
            sx={{ py: 1 }}
          >
              <ListItemIcon>
              {file.mimetype?.startsWith('image/') ? (
                <ImageIcon fontSize="small" />
              ) : file.mimetype === 'application/pdf' ? (
                <PictureAsPdfIcon fontSize="small" />
              ) : (
                <InsertDriveFileIcon fontSize="small" />
              )}
              </ListItemIcon>
              <ListItemText 
              primary={
                <Typography 
                  variant="body2" 
                  sx={{ 
                    overflow: 'hidden', 
                    textOverflow: 'ellipsis', 
                    whiteSpace: 'nowrap',
                    maxWidth: { xs: '150px', sm: '250px', md: '300px' }
                  }}
                >
                  {file.originalname || file.filename || `File ${index + 1}`}
                </Typography>
              }
              secondary={
                file.size ? `Size: ${(file.size / 1024).toFixed(2)} KB` : null
              }
              />
              <ListItemSecondaryAction>
                <Tooltip title="View">
                <IconButton edge="end" aria-label="view" onClick={() => handleViewFile(file)} size="small" sx={{ mr: 1 }}>
                  <VisibilityIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Download">
                <IconButton edge="end" aria-label="download" onClick={() => handleDownloadFile(file)} size="small">
                  <GetAppIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </ListItemSecondaryAction>
            </ListItem>
          ))}
        </List>
      
      {/* File viewing dialog */}
        <FileDisplayDialog 
          open={!!viewingFile}
        file={viewingFile}
        onClose={handleCloseDialog}
        />
    </div>
  );
};

export default FileAttachmentList; 