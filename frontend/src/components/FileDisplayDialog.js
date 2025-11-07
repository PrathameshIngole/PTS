import React from 'react';
import { Dialog, DialogTitle, DialogContent, IconButton, Box, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import FileViewer from './FileViewer';

const FileDisplayDialog = ({ open, file, onClose }) => {
  // Early return if the file is not provided
  if (!file) return null;
  
  // Extract properties from the file object
  const fileId = file._id || file.id;
  const filename = file.originalname || file.filename || 'Document';
  const mimetype = file.mimetype || (file.contentType || '');
  
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      aria-labelledby="file-preview-dialog-title"
    >
      <DialogTitle id="file-preview-dialog-title" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" component="div" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', pr: 2 }}>
          {filename}
        </Typography>
        <IconButton
          edge="end"
          color="inherit"
          onClick={onClose}
          aria-label="close"
          size="small"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ width: '100%', minHeight: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FileViewer fileId={fileId || file} filename={filename} mimetype={mimetype} />
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default FileDisplayDialog; 