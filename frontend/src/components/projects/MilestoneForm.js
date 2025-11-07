import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  FormControlLabel,
  Checkbox,
  Box,
  CircularProgress,
  Alert
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { useDispatch, useSelector } from 'react-redux';
import { updateProject } from '../../redux/slices/projectSlice';
import { selectProjectsStatus, selectProjectsError, selectCurrentProject } from '../../redux/slices/projectSlice';

const MilestoneForm = ({ open, onClose, projectId, milestone }) => {
  const dispatch = useDispatch();
  const status = useSelector(selectProjectsStatus);
  const error = useSelector(selectProjectsError);
  const currentProject = useSelector(selectCurrentProject);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dueDate: new Date(),
    isCompleted: false
  });
  
  // Initialize form data when editing existing milestone
  useEffect(() => {
    if (milestone) {
      setFormData({
        title: milestone.title || '',
        description: milestone.description || '',
        dueDate: milestone.dueDate ? new Date(milestone.dueDate) : new Date(),
        isCompleted: milestone.isCompleted || false
      });
    } else {
      // Reset form for new milestone
      setFormData({
        title: '',
        description: '',
        dueDate: new Date(),
        isCompleted: false
      });
    }
  }, [milestone]);
  
  // Handle text input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Handle date change
  const handleDateChange = (date) => {
    setFormData(prev => ({
      ...prev,
      dueDate: date
    }));
  };
  
  // Handle checkbox change
  const handleCheckboxChange = (e) => {
    const { name, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: checked
    }));
  };
  
  // Handle form submission
  const handleSubmit = async () => {
    if (!currentProject) return;
    
    let updatedMilestones = [...(currentProject.milestones || [])];
    
    if (milestone) {
      // Update existing milestone
      updatedMilestones = updatedMilestones.map(m => 
        m._id === milestone._id ? { ...m, ...formData } : m
      );
    } else {
      // Add new milestone
      updatedMilestones.push({
        ...formData,
        _id: `temp-${Date.now()}` // Temporary ID that will be replaced by server
      });
    }
    
    // Dispatch update project action
    await dispatch(updateProject({
      id: projectId,
      projectData: { milestones: updatedMilestones }
    }));
    
    // Close dialog if successful
    if (status !== 'failed') {
      onClose();
    }
  };
  
  const isSubmitDisabled = !formData.title || !formData.description || !formData.dueDate;
  
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {milestone ? 'Edit Milestone' : 'Add New Milestone'}
      </DialogTitle>
      
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        
        <TextField
          autoFocus
          margin="dense"
          name="title"
          label="Milestone Title"
          fullWidth
          value={formData.title}
          onChange={handleInputChange}
          required
          sx={{ mb: 2 }}
        />
        
        <TextField
          margin="dense"
          name="description"
          label="Description"
          fullWidth
          multiline
          rows={3}
          value={formData.description}
          onChange={handleInputChange}
          required
          sx={{ mb: 2 }}
        />
        
        <LocalizationProvider dateAdapter={AdapterDateFns}>
          <DatePicker
            label="Due Date"
            value={formData.dueDate}
            onChange={handleDateChange}
            slotProps={{
              textField: {
                fullWidth: true,
                sx: { mb: 2 }
              }
            }}
            disablePast
          />
        </LocalizationProvider>
        
        <FormControlLabel
          control={
            <Checkbox
              checked={formData.isCompleted}
              onChange={handleCheckboxChange}
              name="isCompleted"
              color="primary"
            />
          }
          label="Mark as completed"
        />
      </DialogContent>
      
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button 
          onClick={handleSubmit} 
          variant="contained" 
          disabled={isSubmitDisabled || status === 'loading'}
        >
          {status === 'loading' ? (
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <CircularProgress size={20} sx={{ mr: 1 }} />
              Saving...
            </Box>
          ) : milestone ? 'Update' : 'Add'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default MilestoneForm; 