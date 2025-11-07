import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Box,
  Typography,
  CircularProgress,
  FormHelperText,
  Divider,
  ListItemText,
  Checkbox,
  OutlinedInput,
  IconButton,
  Tooltip
} from '@mui/material';
import { Campaign as CampaignIcon, Delete as DeleteIcon } from '@mui/icons-material';
import api from '../../services/api';

const ITEM_HEIGHT = 48;
const ITEM_PADDING_TOP = 8;
const MenuProps = {
  PaperProps: {
    style: {
      maxHeight: ITEM_HEIGHT * 4.5 + ITEM_PADDING_TOP,
      width: 250,
    },
  },
};

const BroadcastModal = ({ open, onClose, onSend, fullWidth = false }) => {
  const [message, setMessage] = useState('');
  const [groups, setGroups] = useState([]);
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [broadcastHistory, setBroadcastHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  
  // State for delete confirmation dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [broadcastToDelete, setBroadcastToDelete] = useState(null);
  
  // Local modal state if not controlled by parent
  const [localOpen, setLocalOpen] = useState(false);
  
  // Determine if we're in standalone mode
  const isStandalone = fullWidth === true && open === undefined;
  
  // Use appropriate open state based on mode
  const isOpen = isStandalone ? true : open;
  
  // Handler for closing that respects the component mode
  const handleClose = () => {
    if (isStandalone) {
      setLocalOpen(false);
    } else if (onClose) {
      onClose();
    }
  };

  // Fetch available groups on modal open
  useEffect(() => {
    // In standalone mode, always load data
    if (isStandalone || open) {
      fetchGroups();
      fetchBroadcastHistory();
    }
  }, [open, isStandalone]);

  const fetchGroups = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/api/chat/broadcast-groups');
      setGroups(Array.isArray(response.data) ? response.data : response.data.data || []);
    } catch (err) {
      console.error('Error fetching broadcast groups:', err);
      setError('Failed to load groups. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchBroadcastHistory = async () => {
    setLoadingHistory(true);
    try {
      const response = await api.get('/api/chat/broadcast-history');
      setBroadcastHistory(Array.isArray(response.data) ? response.data : response.data.data || []);
    } catch (err) {
      console.error('Error fetching broadcast history:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleChange = (event) => {
    const { value } = event.target;
    
    // Filter out the "select-all-option" which could be included sometimes
    // when clicking on the dropdown items
    const filteredValue = Array.isArray(value) 
      ? value.filter(v => v !== 'select-all-option')
      : value;
      
    setSelectedGroups(filteredValue);
  };

  // Function to handle selecting all groups
  const handleSelectAllGroups = () => {
    if (groups.length === 0) return;
    
    // If all groups are already selected, clear the selection
    if (selectedGroups.length === groups.length) {
      setSelectedGroups([]);
    } else {
      // Otherwise select all groups
      setSelectedGroups(groups.map(group => group._id));
    }
  };

  const handleSend = async () => {
    if (!message.trim()) {
      setError('Message content is required');
      return;
    }

    if (selectedGroups.length === 0) {
      setError('Please select at least one group');
      return;
    }

    setSending(true);
    setError('');

    try {
      const response = await api.post('/api/chat/broadcast', {
        content: message,
        groupIds: selectedGroups
      });

      // Handle different response formats
      const success = response.data.success !== false;
      
      if (success) {
        setMessage('');
        setSelectedGroups([]);
        if (onSend) onSend(response.data.messages || response.data);
        fetchBroadcastHistory(); // Refresh the history
        handleClose(); // Close the modal after successful send
      } else {
        setError(response.data.message || 'Failed to send broadcast');
      }
    } catch (err) {
      console.error('Error sending broadcast:', err);
      setError(err.response?.data?.message || 'Failed to send broadcast message');
    } finally {
      setSending(false);
    }
  };

  const formatDate = (dateString) => {
    const options = { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  // Handler for opening delete confirmation dialog
  const handleShowDeleteDialog = (broadcast) => {
    setBroadcastToDelete(broadcast);
    setDeleteDialogOpen(true);
  };
  
  // Function to actually delete the broadcast
  const confirmDelete = async () => {
    if (!broadcastToDelete) return;
    
    try {
      setDeleteLoading(true);
      console.log(`Deleting broadcast with ID: ${broadcastToDelete._id}`);
      
      const response = await api.delete(`/api/chat/broadcast/${broadcastToDelete._id}`);
      
      if (response.status === 200) {
        // Remove the deleted broadcast from state
        setBroadcastHistory(prevBroadcasts => 
          prevBroadcasts.filter(broadcast => broadcast._id !== broadcastToDelete._id)
        );
        alert('Broadcast deleted successfully');
      }
    } catch (error) {
      console.error('Error deleting broadcast:', error.response?.data || error.message);
      alert(error.response?.data?.message || 'Failed to delete broadcast');
    } finally {
      setDeleteLoading(false);
      setDeleteDialogOpen(false);
      setBroadcastToDelete(null);
    }
  };

  return (
    <>
      <Dialog 
        open={isOpen} 
        onClose={handleClose}
        fullWidth={fullWidth}
        maxWidth="md"
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CampaignIcon color="primary" />
          Broadcast Message
        </DialogTitle>
        
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2 }}>
            {/* Left side - Compose broadcast */}
            <Box sx={{ flex: 1, mb: 2 }}>
              <Typography variant="subtitle1" gutterBottom>
                Compose Message
              </Typography>
              
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel id="group-select-label">Select Groups</InputLabel>
                <Select
                  labelId="group-select-label"
                  multiple
                  value={selectedGroups}
                  onChange={handleChange}
                  input={<OutlinedInput label="Select Groups" />}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((value) => {
                        const group = groups.find(g => g._id === value);
                        return <Chip key={value} label={group ? group.name : value} />;
                      })}
                    </Box>
                  )}
                  MenuProps={MenuProps}
                  disabled={loading}
                >
                  {loading ? (
                    <MenuItem disabled>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <CircularProgress size={20} sx={{ mr: 1 }} />
                        Loading groups...
                      </Box>
                    </MenuItem>
                  ) : groups.length === 0 ? (
                    <MenuItem disabled>No groups available</MenuItem>
                  ) : (
                    <>
                      <MenuItem 
                        value="select-all-option" 
                        onClick={handleSelectAllGroups}
                        sx={{ 
                          borderBottom: '1px solid rgba(0,0,0,0.1)',
                          fontWeight: 'bold' 
                        }}
                      >
                        <Checkbox 
                          checked={groups.length > 0 && selectedGroups.length === groups.length} 
                          indeterminate={selectedGroups.length > 0 && selectedGroups.length < groups.length}
                        />
                        <ListItemText primary="Select All Groups" />
                      </MenuItem>
                      
                      {groups.map((group) => (
                        <MenuItem key={group._id} value={group._id}>
                          <Checkbox checked={selectedGroups.indexOf(group._id) > -1} />
                          <ListItemText 
                            primary={group.name} 
                            secondary={group.project ? group.project.title : ''} 
                          />
                        </MenuItem>
                      ))}
                    </>
                  )}
                </Select>
                <FormHelperText>
                  {selectedGroups.length > 0 
                    ? `Selected ${selectedGroups.length} group${selectedGroups.length > 1 ? 's' : ''}` 
                    : 'Select the groups to broadcast to'}
                </FormHelperText>
              </FormControl>
              
              <TextField
                fullWidth
                label="Broadcast Message"
                multiline
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message to broadcast to all selected groups..."
                variant="outlined"
                disabled={sending}
                error={error && error.includes('content')}
                helperText={error && error.includes('content') ? error : ''}
              />
            </Box>
            
            {/* Right side - Recent broadcasts */}
            <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' } }} />
            <Divider sx={{ display: { xs: 'block', md: 'none' }, my: 1 }} />
            
            <Box sx={{ flex: 1, maxHeight: 400, overflow: 'auto' }}>
              <Typography variant="subtitle1" gutterBottom>
                Recent Broadcasts
              </Typography>
              
              {loadingHistory ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                  <CircularProgress size={24} />
                </Box>
              ) : broadcastHistory.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                  No recent broadcasts found
                </Typography>
              ) : (
                broadcastHistory.map((broadcast) => (
                  <Box 
                    key={broadcast._id} 
                    sx={{ 
                      mb: 2, 
                      p: 1.5, 
                      borderRadius: 1, 
                      bgcolor: 'background.paper',
                      border: '1px solid',
                      borderColor: 'divider'
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Typography variant="subtitle2">
                        To: {broadcast.group?.name || 'Unknown Group'}
                      </Typography>
                      <Tooltip title="Delete">
                        <IconButton 
                          size="small" 
                          onClick={() => handleShowDeleteDialog(broadcast)}
                          sx={{ 
                            opacity: 0.6,
                            '&:hover': { opacity: 1 }
                          }}
                        >
                          <DeleteIcon fontSize="small" color="error" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                    <Typography variant="body2" sx={{ mb: 1, whiteSpace: 'pre-wrap' }}>
                      {broadcast.content}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatDate(broadcast.createdAt)}
                    </Typography>
                  </Box>
                ))
              )}
            </Box>
          </Box>
        </DialogContent>
        
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleClose} disabled={sending}>
            Cancel
          </Button>
          <Button 
            onClick={handleSend} 
            variant="contained" 
            color="primary"
            disabled={sending || selectedGroups.length === 0 || !message.trim()}
            startIcon={sending ? <CircularProgress size={20} /> : <CampaignIcon />}
          >
            {sending ? 'Sending...' : 'Send Broadcast'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setBroadcastToDelete(null);
        }}
        aria-labelledby="delete-broadcast-dialog-title"
      >
        <DialogTitle id="delete-broadcast-dialog-title">
          Confirm Delete Broadcast
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Are you sure you want to delete this broadcast message? This action cannot be undone.
          </Typography>
          {broadcastToDelete && (
            <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                "{broadcastToDelete.content.length > 100 
                  ? `${broadcastToDelete.content.substring(0, 100)}...` 
                  : broadcastToDelete.content}"
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => {
              setDeleteDialogOpen(false);
              setBroadcastToDelete(null);
            }}
            color="primary"
          >
            Cancel
          </Button>
          <Button 
            onClick={confirmDelete} 
            color="error" 
            variant="contained"
            disabled={deleteLoading}
            startIcon={deleteLoading ? <CircularProgress size={20} /> : null}
          >
            {deleteLoading ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default BroadcastModal; 