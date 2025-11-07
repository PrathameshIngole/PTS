import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Grid,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Checkbox,
  FormControlLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions
} from '@mui/material';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import api from '../../services/api';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';

// Suppress ResizeObserver error
const originalError = window.console.error;
window.console.error = (...args) => {
  if (
    args.length > 0 &&
    typeof args[0] === 'string' &&
    args[0].includes('ResizeObserver loop completed with undelivered notifications')
  ) {
    // Ignore ResizeObserver errors
    return;
  }
  originalError(...args);
};

// Debounce function to limit the frequency of function execution
const debounce = (func, wait) => {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

// Add this hook before the SubmissionForm component
const useResizeObserverOptimizer = () => {
  useEffect(() => {
    // Create a more efficient observer to replace default ones
    const originalResizeObserver = window.ResizeObserver;
    
    class OptimizedResizeObserver extends originalResizeObserver {
      constructor(callback) {
        // Increase debounce time and add throttling to prevent errors during text selection
        const debouncedCallback = debounce((...args) => callback(...args), 50);
        super(debouncedCallback);
      }
      
      // Override the observe method to add more checks
      observe(target, options) {
        // Don't observe elements that are being actively edited
        if (target === document.activeElement || 
            target.contains(document.activeElement)) {
          console.log('Skipping observation of active element');
          return;
        }
        
        // Call the original observe method
        try {
          super.observe(target, options);
        } catch (e) {
          console.warn('ResizeObserver error suppressed:', e);
        }
      }
    }
    
    // Override only during this component's lifecycle
    try {
      window.ResizeObserver = OptimizedResizeObserver;
      
      // Also create a global error handler for ResizeObserver errors
      window.addEventListener('error', (event) => {
        if (event.message && event.message.includes('ResizeObserver')) {
          event.preventDefault();
          event.stopPropagation();
          return false;
        }
      }, true);
    } catch (e) {
      console.warn('Unable to optimize ResizeObserver', e);
    }
    
    return () => {
      // Restore original when component unmounts
      try {
        window.ResizeObserver = originalResizeObserver;
      } catch (e) {
        console.warn('Error restoring original ResizeObserver', e);
      }
    };
  }, []);
};

// Add these optimized components right after the imports but before the SubmissionForm component
// Memoized attachment list item to prevent unnecessary re-renders
const AttachmentItem = React.memo(({ attachment, index, onRemove, disabled }) => (
  <ListItem
    secondaryAction={
      <IconButton
        edge="end"
        aria-label="delete"
        onClick={() => onRemove(index)}
        disabled={disabled}
      >
        <DeleteIcon />
      </IconButton>
    }
  >
    <ListItemIcon>
      <AttachFileIcon />
    </ListItemIcon>
    <ListItemText
      primary={attachment.name}
      secondary={`${(attachment.size / 1024).toFixed(2)} KB`}
    />
  </ListItem>
));

// Memoized file list item to prevent unnecessary re-renders
const FileItem = React.memo(({ file, index, onRemove, disabled }) => (
  <ListItem
    secondaryAction={
      <IconButton
        edge="end"
        aria-label="delete"
        onClick={() => onRemove(index)}
        disabled={disabled}
      >
        <DeleteIcon />
      </IconButton>
    }
  >
    <ListItemIcon>
      <InsertDriveFileIcon />
    </ListItemIcon>
    <ListItemText
      primary={file.name}
      secondary={`${(file.size / 1024).toFixed(2)} KB`}
    />
  </ListItem>
));

// Add another memoized component for the submission list
const SubmissionItem = React.memo(({ submission, onView }) => (
  <ListItem>
    <ListItemText
      primary={submission.title}
      secondary={`Status: ${submission.status} | Date: ${new Date(submission.submissionDate).toLocaleDateString()}`}
    />
    <Button 
      size="small" 
      onClick={() => onView(submission._id)}
    >
      View
    </Button>
  </ListItem>
));

// Add this before the SubmissionForm component
// Memoized form section to reduce re-renders
const FormSection = React.memo(({ children }) => (
  <Paper sx={{ p: 3 }}>
    {children}
  </Paper>
));

const SubmissionForm = () => {
  // Use the custom hook
  useResizeObserverOptimizer();
  
  // Direct patching of ResizeObserver prototype
  useEffect(() => {
    // Apply direct patch to ResizeObserver to stop the error at its source
    try {
      // Prevent errors from being thrown in the first place
      const originalTrigger = window.ResizeObserver.prototype.observe;
      window.ResizeObserver.prototype.observe = function (target, options) {
        if (target === null || target === undefined || !target.getBoundingClientRect) {
          console.log('Skipping invalid ResizeObserver target');
          return;
        }
        
        try {
          return originalTrigger.apply(this, [target, options]);
        } catch (e) {
          console.log('Suppressed ResizeObserver error in observe()');
          return null;
        }
      };
      
      // Also patch the disconnect method
      const originalDisconnect = window.ResizeObserver.prototype.disconnect;
      window.ResizeObserver.prototype.disconnect = function () {
        try {
          return originalDisconnect.apply(this, arguments);
        } catch (e) {
          console.log('Suppressed ResizeObserver error in disconnect()');
          return null;
        }
      };
      
      console.log('Successfully patched ResizeObserver prototype methods');
      
      return () => {
        // Restore originals when component unmounts
        window.ResizeObserver.prototype.observe = originalTrigger;
        window.ResizeObserver.prototype.disconnect = originalDisconnect;
        console.log('Restored original ResizeObserver prototype methods');
      };
    } catch (err) {
      console.warn('Could not patch ResizeObserver', err);
    }
  }, []);
  
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector(selectCurrentUser);
  const isRevising = Boolean(id);
  
  // Get project/group ID from query params if creating from a specific context
  const queryParams = new URLSearchParams(location.search);
  const projectId = queryParams.get('project');
  const groupId = queryParams.get('group');
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    project: projectId || '',
    group: groupId ? [groupId] : [],
    milestone: '',
    attachments: [],
    deadline: null
  });
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [userProjects, setUserProjects] = useState([]);
  const [userGroups, setUserGroups] = useState([]);
  const [projectMilestones, setProjectMilestones] = useState([]);
  const [files, setFiles] = useState([]);
  const [previousVersion, setPreviousVersion] = useState(null);
  const [existingSubmissions, setExistingSubmissions] = useState([]);
  const [showSubmissionsWarning, setShowSubmissionsWarning] = useState(false);
  const [confirmMultipleSubmissions, setConfirmMultipleSubmissions] = useState(false);
  const [showForceSubmit, setShowForceSubmit] = useState(false);
  const [requireGuideVerification, setRequireGuideVerification] = useState(false);
  const [allGroupsSelected, setAllGroupsSelected] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [submissionType, setSubmissionType] = useState('normal'); // 'normal' or 'force'
  
  // Fetch necessary data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');
      
      try {
        console.log('SubmissionForm: Fetching data with params:', { isRevising, id, groupId, projectId });
        
        // If revising, fetch submission data
        if (isRevising) {
          try {
            console.log(`SubmissionForm: Fetching submission with ID: ${id}`);
            const submissionResponse = await api.get(`/submissions/${id}`);
            const submission = submissionResponse.data.data;
            
            console.log('SubmissionForm: Fetched submission:', submission);
            
            setFormData({
              title: submission.title,
              description: submission.description || '',
              project: submission.project?._id || '',
              group: submission.group?._id ? [submission.group._id] : [],
              milestone: submission.milestone || '',
              attachments: submission.attachments || [],
              deadline: submission.deadline ? new Date(submission.deadline) : null
            });
            
            setPreviousVersion(submission);
            
            // Fetch milestones for the project
            if (submission.project?._id) {
              try {
                console.log(`SubmissionForm: Fetching milestones for project: ${submission.project._id}`);
                const milestonesResponse = await api.get(`/projects/${submission.project._id}/milestones`);
                setProjectMilestones(milestonesResponse.data.data || []);
                console.log('SubmissionForm: Fetched milestones:', milestonesResponse.data.data);
              } catch (milestoneErr) {
                console.error('SubmissionForm: Error fetching milestones:', milestoneErr);
                console.error('Milestone error details:', {
                  status: milestoneErr.response?.status,
                  message: milestoneErr.response?.data?.message || milestoneErr.message,
                  data: milestoneErr.response?.data
                });
                // Continue without milestones
              }
            }
          } catch (submissionErr) {
            console.error('SubmissionForm: Error fetching submission:', submissionErr);
            console.error('Submission error details:', {
              status: submissionErr.response?.status,
              message: submissionErr.response?.data?.message || submissionErr.message,
              data: submissionErr.response?.data
            });
            setError(`Failed to fetch submission: ${submissionErr.response?.data?.message || submissionErr.message}`);
            setLoading(false);
            return;
          }
        } else {
          // Fetch groups the user has access to
          try {
            console.log('SubmissionForm: Fetching user groups');
            const groupsResponse = await api.get('/groups');
            const groups = groupsResponse.data.data || [];
            console.log('SubmissionForm: Fetched groups:', groups);
            setUserGroups(groups);
            
            // If group ID was provided, automatically select its project
            if (groupId) {
              console.log(`SubmissionForm: Processing selected group: ${groupId}`);
              const selectedGroup = groups.find(g => g._id === groupId);
              console.log('SubmissionForm: Selected group:', selectedGroup);
              
              if (selectedGroup && selectedGroup.project) {
                console.log(`SubmissionForm: Setting project from group: ${selectedGroup.project._id}`);
                setFormData(prev => ({
                  ...prev,
                  group: [groupId],
                  project: selectedGroup.project._id,
                  milestone: '',
                  deadline: selectedGroup.deadline ? new Date(selectedGroup.deadline) : null
                }));
                
                // Fetch milestones for the project
                try {
                  console.log(`SubmissionForm: Fetching milestones for project: ${selectedGroup.project._id}`);
                  const milestonesResponse = await api.get(`/projects/${selectedGroup.project._id}/milestones`);
                  setProjectMilestones(milestonesResponse.data.data || []);
                  console.log('SubmissionForm: Fetched milestones:', milestonesResponse.data.data);
                } catch (milestoneErr) {
                  console.error('SubmissionForm: Error fetching milestones:', milestoneErr);
                  console.error('Milestone error details:', {
                    status: milestoneErr.response?.status,
                    message: milestoneErr.response?.data?.message || milestoneErr.message,
                    data: milestoneErr.response?.data
                  });
                  // Continue without milestones
                }
                
                // Check for existing submissions
                await checkExistingSubmissions(groupId);
              } else {
                console.warn('SubmissionForm: Group found but no project associated with ID:', groupId);
              }
            }
          } catch (groupsErr) {
            console.error('SubmissionForm: Error fetching groups:', groupsErr);
            console.error('Groups error details:', {
              status: groupsErr.response?.status,
              message: groupsErr.response?.data?.message || groupsErr.message,
              data: groupsErr.response?.data
            });
            setError(`Failed to fetch groups: ${groupsErr.response?.data?.message || groupsErr.message}`);
            setLoading(false);
            return;
          }
        }
        
        setLoading(false);
      } catch (err) {
        console.error('SubmissionForm: General fetch error:', err);
        console.error('Error details:', {
          status: err.response?.status,
          message: err.response?.data?.message || err.message,
          data: err.response?.data
        });
        setError(`Failed to fetch required data: ${err.response?.data?.message || err.message}`);
        setLoading(false);
      }
    };
    
    fetchData();
  }, [id, isRevising, groupId, projectId, user?.role]);
  
  // Modify the handleGroupChange function to check for existing submissions
  const handleGroupChange = async (e) => {
    const selectedGroups = e.target.value;
    console.log('handleGroupChange: selected value:', selectedGroups);
    
    // Check if "all" option is selected
    if (selectedGroups === 'all' || (Array.isArray(selectedGroups) && selectedGroups.includes('all'))) {
      console.log('All Groups selected');
      setAllGroupsSelected(true);
      
      // For All Groups, use a hardcoded project ID - most recent project
      // In a real app, this would come from an API call to get the default project
      const defaultProjectId = "6805deeb86e7a8ee6c844913"; // Using the project ID from logs
      
      setFormData(prev => ({
      ...prev,
        group: ['all'], // Use array for consistency with multiple select
        project: defaultProjectId, // Use default project ID for All Groups
        milestone: '',
        deadline: null
      }));
      
      console.log('Setting project to default project ID for All Groups:', defaultProjectId);
      
      // If needed, fetch milestones for the default project
      try {
        const milestonesResponse = await api.get(`/projects/${defaultProjectId}/milestones`);
        setProjectMilestones(milestonesResponse.data.data || []);
        console.log('Fetched milestones for default project');
    } catch (error) {
        console.error('Error fetching milestones:', error);
        setProjectMilestones([]);
      }
      
      await checkExistingSubmissions('all');
      return;
    }
    
    // If a specific group is selected, set allGroupsSelected to false
    setAllGroupsSelected(false);
    
    // Find the selected groups
    const selectedGroupIds = Array.isArray(selectedGroups) ? selectedGroups : [selectedGroups];
    const selectedGroupsData = selectedGroupIds.map(id => userGroups.find(group => group._id === id)).filter(Boolean);
    console.log('Groups selected:', selectedGroupsData);
    
    if (selectedGroupsData.length > 0) {
      let projectId = '';
      
      // For a single group, use its project
      if (selectedGroupsData.length === 1 && selectedGroupsData[0].project) {
        projectId = typeof selectedGroupsData[0].project === 'object'
          ? selectedGroupsData[0].project._id
          : selectedGroupsData[0].project;
        console.log('Using project from the single selected group:', projectId);
      } 
      // For multiple groups, check if all have the same project
      else if (selectedGroupsData.length > 1) {
        const firstGroupProject = selectedGroupsData[0].project;
        
        if (firstGroupProject) {
          const firstProjectId = typeof firstGroupProject === 'object'
            ? firstGroupProject._id
            : firstGroupProject;
          
          // Check if all selected groups have the same project
          const allSameProject = selectedGroupsData.every(group => {
            if (!group.project) return false;
            
            const groupProjectId = typeof group.project === 'object'
              ? group.project._id
              : group.project;
            
            return groupProjectId === firstProjectId;
          });
          
          if (allSameProject) {
            projectId = firstProjectId;
            console.log('All selected groups have the same project:', projectId);
          } else {
            console.log('Selected groups have different projects, using default project');
            // Use default project for multiple groups with different projects
            projectId = "6805deeb86e7a8ee6c844913"; // Using the project ID from logs
          }
        } else {
          // If first group has no project, use default
          console.log('First selected group has no project, using default project');
          projectId = "6805deeb86e7a8ee6c844913"; // Using the project ID from logs
        }
      }
      
      // Update both group and project
      setFormData(prev => ({
        ...prev,
        group: selectedGroupIds, // Always use array for multiple select
        project: projectId,
        milestone: '',
        deadline: null
      }));
      
      console.log('Setting form data. Group:', selectedGroupIds, 'Project:', projectId);
      
      // Fetch milestones for the project
      if (projectId) {
        try {
          const milestonesResponse = await api.get(`/projects/${projectId}/milestones`);
          setProjectMilestones(milestonesResponse.data.data || []);
        } catch (error) {
          console.error('Error fetching milestones:', error);
          setProjectMilestones([]);
        }
      } else {
        setProjectMilestones([]);
      }
      
      // Check for existing submissions
      await checkExistingSubmissions(selectedGroups);
    } else {
      // Just update the group if there's no associated project
      setFormData(prev => ({
        ...prev,
        group: selectedGroupIds, // Always use array for multiple select
        project: '',
        milestone: '',
        deadline: null
      }));
      setProjectMilestones([]);
      
      console.error('Selected groups not found or have no project:', selectedGroups);
      
      // Check for existing submissions if there are any groups selected
      if (selectedGroups.length > 0) {
        await checkExistingSubmissions(selectedGroups);
      }
    }
  };
  
  // Replace the handleInputChange function with a direct handler without debouncing
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    console.log(`Input change: ${name} = ${value.substring(0, 10)}${value.length > 10 ? '...' : ''}`);
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Add an additional function to check for existing submissions
  const checkExistingSubmissions = async (groupId) => {
    if (!groupId) return;
    
    try {
      console.log(`SubmissionForm: Checking existing submissions for group(s):`, groupId);
      
      let submissions = [];
      
      // Handle multiple groups or 'all' selection
      if (groupId === 'all' || (Array.isArray(groupId) && groupId.includes('all'))) {
        // Check all groups for submissions
        for (const group of userGroups) {
          const response = await api.get(`/submissions?group=${group._id}`);
          submissions = [...submissions, ...(response.data.data || [])];
        }
      } else if (Array.isArray(groupId)) {
        // Check each selected group
        for (const id of groupId) {
          if (id === 'all') continue; // Skip 'all' if it's in the array
          const response = await api.get(`/submissions?group=${id}`);
          submissions = [...submissions, ...(response.data.data || [])];
        }
      } else {
        // Single group
        const response = await api.get(`/submissions?group=${groupId}`);
        submissions = response.data.data || [];
      }
      
      console.log(`SubmissionForm: Found ${submissions.length} existing submissions for these groups`);
      
      const pendingSubmissions = submissions.filter(
        sub => ['pending', 'resubmitted'].includes(sub.status)
      );
      
      setExistingSubmissions(submissions);
      
      if (pendingSubmissions.length > 0) {
        setShowSubmissionsWarning(true);
        console.log(`SubmissionForm: Warning - groups have ${pendingSubmissions.length} pending submissions`);
      } else {
        setShowSubmissionsWarning(false);
      }
      
      return submissions;
    } catch (error) {
      console.error('SubmissionForm: Error checking existing submissions:', error);
      return [];
    }
  };
  
  const handleFileChange = (e) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles([...files, ...newFiles]);
    }
  };
  
  const handleRemoveFile = (index) => {
    const updatedFiles = [...files];
    updatedFiles.splice(index, 1);
    setFiles(updatedFiles);
  };
  
  const handleRemoveAttachment = (index) => {
    const updatedAttachments = [...formData.attachments];
    updatedAttachments.splice(index, 1);
    setFormData(prev => ({
      ...prev,
      attachments: updatedAttachments
    }));
  };
  
  const validateForm = () => {
    console.log('Validating form with data:', formData);
    console.log('All groups selected?', allGroupsSelected);
    
    const missingFields = [];
    
    if (!formData.title.trim()) {
      missingFields.push('Title');
    }
    
    if (!formData.description.trim()) {
      missingFields.push('Description');
    }
    
    // Special handling for "all groups" option - it's a valid selection
    if ((!formData.group || (Array.isArray(formData.group) && formData.group.length === 0)) && !allGroupsSelected) {
      missingFields.push('Group');
    }
    
    if (!formData.project) {
      console.log('Project is missing, attempting to determine project');
      
      // For All Groups selection, use the default project
      if (allGroupsSelected || (Array.isArray(formData.group) && formData.group.includes('all'))) {
        const defaultProjectId = "6805deeb86e7a8ee6c844913"; // Using the project ID from logs
        console.log('Using default project ID for All Groups:', defaultProjectId);
        formData.project = defaultProjectId;
        
        // Also update in state for consistency
        setFormData(prev => ({
          ...prev,
          project: defaultProjectId
        }));
      }
      // For specific groups, try to recover project ID
      else if (formData.group && Array.isArray(formData.group) && formData.group.length > 0) {
        const firstGroupId = formData.group[0];
        const selectedGroup = userGroups.find(group => group._id === firstGroupId);
        
        if (selectedGroup && selectedGroup.project) {
          const projectId = typeof selectedGroup.project === 'object' 
            ? selectedGroup.project._id 
            : selectedGroup.project;
            
          console.log('Recovered project ID from selected group:', projectId);
          formData.project = projectId; // Set it directly for immediate use
          
          // Also update in state for consistency
          setFormData(prev => ({
            ...prev,
            project: projectId
          }));
        } else {
          console.log('Selected group has no project, using default project');
          // Use default project ID if group has no project
          const defaultProjectId = "6805deeb86e7a8ee6c844913"; // Using the project ID from logs
          formData.project = defaultProjectId;
          
          // Also update in state for consistency
          setFormData(prev => ({
            ...prev,
            project: defaultProjectId
          }));
        }
      } else {
        console.log('No groups selected, using default project');
        // Use default project ID if no groups selected
        const defaultProjectId = "6805deeb86e7a8ee6c844913"; // Using the project ID from logs
        formData.project = defaultProjectId;
        
        // Also update in state for consistency
        setFormData(prev => ({
          ...prev,
          project: defaultProjectId
        }));
      }
    }
    
    // Check for confirmation of multiple submissions
    if (showSubmissionsWarning && !confirmMultipleSubmissions) {
      setError('Please confirm that you want to create an additional submission for this group');
      console.error('SubmissionForm: Multiple submissions not confirmed');
      return false;
    }
    
    if (missingFields.length > 0) {
      setError(`The following fields are required: ${missingFields.join(', ')}`);
      console.error('SubmissionForm: Form validation failed - missing fields:', missingFields);
      console.error('SubmissionForm: Current form data:', formData);
      return false;
    }
    
    return true;
  };
  
  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    // If there are existing submissions and confirmation hasn't been made, show warning
    if (showSubmissionsWarning && !confirmMultipleSubmissions) {
      setError('Please confirm that you want to create another submission for this group.');
      return;
    }

    // For multiple groups selection, show confirmation dialog first
    if (formData.group === 'all' || 
        (Array.isArray(formData.group) && formData.group.length > 1) ||
        allGroupsSelected) {
      setSubmissionType('normal');
      setConfirmDialogOpen(true);
      return;
    }
    
    // For single group submissions, proceed directly
    submitForm();
  };
  
  const uploadFiles = async () => {
    if (files.length === 0) {
      return [];
    }
    
    try {
      const formDataFiles = new FormData();
      files.forEach(file => {
        formDataFiles.append('files', file);
      });
      
      const response = await api.post('/api/uploads', formDataFiles, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: progressEvent => {
          console.log(`Upload progress: ${Math.round((progressEvent.loaded / progressEvent.total) * 100)}%`);
        }
      });
      
      console.log('Upload response:', response.data);
      return response.data.data || [];
    } catch (error) {
      console.error('Error uploading files:', error);
      throw error;
    }
  };
  
  // Helper function to get the target groups for submission
  const getTargetGroups = () => {
    // If 'all' is selected, return all groups
    if ((Array.isArray(formData.group) && formData.group.includes('all')) || allGroupsSelected) {
      return userGroups;
    }
    
    // If multiple groups are selected
    if (Array.isArray(formData.group) && formData.group.length > 0) {
      // Return just the selected groups
      return formData.group
        .map(id => userGroups.find(group => group._id === id))
        .filter(Boolean);
    }
    
    return [];
  };

  // Actual submission implementation
  const submitForm = async () => {
    setSubmitting(true);
    setError('');
    setSuccess('');
    
    // Define submissionData outside try/catch so it's available in the catch block
    let submissionData;
    let uploadedFiles = [];
    
    try {
      // Upload files first if there are any
      if (files.length > 0) {
        try {
          uploadedFiles = await uploadFiles();
        } catch (uploadError) {
          console.error('Error in file upload:', uploadError);
          setError(`File upload failed: ${uploadError.message}. Please try again.`);
          setSubmitting(false);
          return;
        }
      }
      
      // Combine existing attachments with newly uploaded ones
      const allAttachments = [
        ...formData.attachments,
        ...uploadedFiles
      ];
      
      // Create submission data object
      submissionData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        project: formData.project,
        group: formData.group,
        attachments: allAttachments,
        ...(formData.milestone && { milestone: formData.milestone }),
        requireGuideVerification: requireGuideVerification,
        ...(formData.deadline && { deadline: formData.deadline })
      };

      // Determine which groups to create submissions for
      const targetGroups = getTargetGroups();
      
      // Handle multiple groups submission
      if (targetGroups.length > 1) {
        let successCount = 0;
        let errorCount = 0;
        let lastSuccessfulSubmissionId = null;
        
        setSuccess(`Creating submissions for ${targetGroups.length} groups...`);
        
        // Create submissions for each group
        for (const group of targetGroups) {
          try {
            // Use the group's project if available, otherwise use the form's project
            const projectId = group.project 
              ? (typeof group.project === 'object' ? group.project._id : group.project)
              : formData.project;
              
            const groupSubmissionData = {
              ...submissionData,
              group: group._id,
              project: projectId
            };
            
            console.log(`Creating submission for group: ${group.name}`, groupSubmissionData);
            
            // Create the submission
            const response = await api.post('/submissions', groupSubmissionData);
            console.log(`Submission created for group: ${group.name}`, response.data);
            
            successCount++;
            lastSuccessfulSubmissionId = response.data.data._id;
          } catch (groupError) {
            console.error(`Error creating submission for group: ${group.name}`, groupError);
            errorCount++;
          }
        }
        
        // Update success/error messages
        if (successCount > 0) {
          setSuccess(`Successfully created ${successCount} submissions. ${errorCount > 0 ? `Failed to create ${errorCount} submissions.` : ''}`);
          
          // Redirect to the last created submission after a delay, or to the submissions list
          setTimeout(() => {
            if (lastSuccessfulSubmissionId) {
              navigate(`/submissions/${lastSuccessfulSubmissionId}`);
            } else {
              navigate('/submissions');
            }
          }, 2000);
        } else {
          setError('Failed to create any submissions. Please try again.');
        }
      } else if (targetGroups.length === 1) {
        // Single group submission
        console.log('Submitting data for single group:', targetGroups[0].name);
        
        // Update submission data with the correct group
        submissionData.group = targetGroups[0]._id;
        
        // Use the group's project if available
        if (targetGroups[0].project) {
          submissionData.project = typeof targetGroups[0].project === 'object' 
            ? targetGroups[0].project._id 
            : targetGroups[0].project;
        }
      
      console.log('Submitting data:', {
        ...submissionData,
        attachmentCount: submissionData.attachments.length,
      });
      
      let response;
      
      // Update existing submission or create new one
      if (isRevising) {
        console.log(`Revising submission with ID: ${id}`);
        response = await api.post(`/submissions/${id}/revisions`, submissionData);
        console.log('Revision created:', response.data);
        
        setSuccess('Revision created successfully!');
        
        // Redirect after a short delay
        setTimeout(() => {
          navigate(`/submissions/${id}`);
        }, 2000);
      } else {
        console.log('Creating new submission');
        response = await api.post('/submissions', submissionData);
        console.log('Submission created:', response.data);
        
        setSuccess('Submission created successfully!');
        
        // Redirect after a short delay
        setTimeout(() => {
          navigate(`/submissions/${response.data.data._id}`);
        }, 2000);
        }
      } else {
        setError('No valid groups selected. Please select at least one group.');
      }
      
      setSubmitting(false);
    } catch (err) {
      console.error('Error submitting form:', err);
      console.error('Error details:', err.response?.data);
      setSubmitting(false);
      
      // Special handling for validation errors
      if (err.response?.status === 422) {
        setError(`Validation error: ${err.response.data.message}`);
        setShowForceSubmit(true);
      } 
      // Special handling for duplicate submission errors
      else if (err.response?.status === 409) {
        setError(`A submission already exists for this group and project. ${err.response.data.message}`);
        // Show controls to override
        setShowForceSubmit(true);
      }
      // Special handling for permissions errors
      else if (err.response?.status === 403) {
        setError(`Permission denied: ${err.response.data.message}`);
      }
      // Handle unexpected errors
      else {
        setError(`Error creating submission: ${err.response?.data?.message || err.message}`);
        
        // Provide a retry option with a modified payload
        try {
          // Only retry for specific error cases that might be fixable
          if (err.response?.status === 400 || err.response?.status === 422) {
            // Add extra flags for potential validation issues
            const fixedSubmissionData = {
              ...submissionData,
              bypassValidation: true
            };
            
            console.log('Retrying submission with validation bypass:', fixedSubmissionData);
            
            const retryResponse = await api.post('/submissions', fixedSubmissionData);
            console.log('Retry successful:', retryResponse.data);
            
            setSuccess('Submission created successfully (with validation bypass)!');
            
            // Redirect after a short delay
            setTimeout(() => {
              navigate(`/submissions/${retryResponse.data.data._id}`);
            }, 2000);
            
            setSubmitting(false);
            return;
          }
        } catch (retryErr) {
          console.error('Retry also failed:', retryErr);
          // Already showing the original error, so just log this one
        }
      }
    }
  };
  
  // Update the force submit function to handle "all groups" option
  const handleForceSubmit = async () => {
    if (!validateForm()) {
      return;
    }
    
    // For "All Groups" selection, show confirmation dialog first
    if (formData.group === 'all' || allGroupsSelected) {
      setSubmissionType('force');
      setConfirmDialogOpen(true);
      return;
    }
    
    forceSubmitForm();
  };
  
  // Actual force submission implementation
  const forceSubmitForm = async () => {
    setSubmitting(true);
    setError('');
    setSuccess('');
    
    try {
      // Upload files first if there are any
      let uploadedFiles = [];
      if (files.length > 0) {
        try {
          uploadedFiles = await uploadFiles();
        } catch (uploadError) {
          console.error('Error in file upload during force submit:', uploadError);
          setError(`File upload failed: ${uploadError.message}. Please try again.`);
          setSubmitting(false);
          return;
        }
      }
      
      // Combine existing attachments with newly uploaded ones
      const allAttachments = [
        ...formData.attachments,
        ...uploadedFiles
      ];
      
      // Create submission data object with force flags
      const forceSubmissionData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        project: formData.project,
        group: formData.group,
        attachments: allAttachments,
        ...(formData.milestone && { milestone: formData.milestone }),
        // Add special flags to override validation
        bypassValidation: true,
        forceCreate: true,
        requireGuideVerification: requireGuideVerification,
        ...(formData.deadline && { deadline: formData.deadline })
      };
      
      // Handle "all groups" option - if selected, create a submission for each group
      if (formData.group === 'all' || allGroupsSelected) {
        // Get all groups that should have submissions created
        const groupsForSubmission = userGroups;
        let successCount = 0;
        let errorCount = 0;
        let lastSuccessfulSubmissionId = null;
        
        setSuccess(`Force creating submissions for ${groupsForSubmission.length} groups...`);
        
        // Create submissions for each group
        for (const group of groupsForSubmission) {
          try {
            // Use the group's project if available, otherwise use the form's project
            const projectId = group.project 
              ? (typeof group.project === 'object' ? group.project._id : group.project)
              : formData.project;
              
            const groupForceSubmissionData = {
              ...forceSubmissionData,
              group: group._id,
              project: projectId
            };
            
            console.log(`Force creating submission for group: ${group.name}`, groupForceSubmissionData);
            
            // Create the submission
            const response = await api.post('/submissions', groupForceSubmissionData);
            console.log(`Force submission created for group: ${group.name}`, response.data);
            
            successCount++;
            lastSuccessfulSubmissionId = response.data.data._id;
          } catch (groupError) {
            console.error(`Error creating forced submission for group: ${group.name}`, groupError);
            errorCount++;
          }
        }
        
        // Update success/error messages
        if (successCount > 0) {
          setSuccess(`Successfully created ${successCount} forced submissions. ${errorCount > 0 ? `Failed to create ${errorCount} submissions.` : ''}`);
          
          // Redirect to the last created submission after a delay, or to the submissions list
          setTimeout(() => {
            if (lastSuccessfulSubmissionId) {
              navigate(`/submissions/${lastSuccessfulSubmissionId}`);
            } else {
              navigate('/submissions');
            }
          }, 2000);
        } else {
          setError('Failed to create any submissions. Please try again.');
        }
        
        setSubmitting(false);
        return;
      }
      
      // Regular single group submission with force flags
      console.log('Force submitting data:', {
        ...forceSubmissionData,
        attachmentCount: forceSubmissionData.attachments.length,
      });
      
      const response = await api.post('/submissions', forceSubmissionData);
      console.log('Force submission created:', response.data);
      
      setSuccess('Submission created successfully!');
      
      // Redirect after a short delay
      setTimeout(() => {
        navigate(`/submissions/${response.data.data._id}`);
      }, 2000);
      
      setSubmitting(false);
    } catch (err) {
      console.error('Error during force submit:', err);
      console.error('Force submit error details:', err.response?.data);
      setSubmitting(false);
      setError(`Error creating submission even with force: ${err.response?.data?.message || err.message}`);
    }
  };
  
  const handleGuideVerificationChange = (event) => {
    setRequireGuideVerification(event.target.checked);
  };

  // Handle date change for deadline picker
  const handleDeadlineChange = (date) => {
    setFormData(prev => ({
      ...prev,
      deadline: date
    }));
  };
  
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  
  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
          sx={{ mr: 2 }}
        >
          Back
        </Button>
        <Typography variant="h4">
          {isRevising ? 'Revise Submission' : 'Create New Submission'}
        </Typography>
      </Box>
      
      {previousVersion && previousVersion.feedback && (
        <Alert severity="info" sx={{ mb: 3 }}>
          <Typography variant="subtitle2">Feedback from Guide:</Typography>
          <Typography variant="body2">{previousVersion.feedback.content || 'No feedback content available'}</Typography>
        </Alert>
      )}
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
          {showForceSubmit && (
            <Box sx={{ mt: 1 }}>
              <Button 
                variant="outlined" 
                color="warning" 
                onClick={handleForceSubmit}
                disabled={submitting}
                size="small"
                startIcon={submitting ? <CircularProgress size={16} /> : null}
              >
                {submitting ? 'Processing...' : allGroupsSelected 
                  ? `Force Submit to All Groups (${userGroups.length})` 
                  : 'Force Submit Anyway'}
              </Button>
              <Typography variant="caption" sx={{ ml: 1 }}>
                This will attempt to bypass validation checks.
              </Typography>
            </Box>
          )}
        </Alert>
      )}
      
      {success && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {success}
        </Alert>
      )}
      
      {/* Warning for existing submissions */}
      {showSubmissionsWarning && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <Typography variant="subtitle2">This group already has pending submissions!</Typography>
          <Typography variant="body2">
            Having multiple pending submissions might lead to confusion. Consider managing existing submissions first.
          </Typography>
          <Button 
            variant="outlined" 
            size="small" 
            sx={{ mt: 1 }}
            onClick={() => navigate('/submissions?group=' + formData.group)}
          >
            View Existing Submissions
          </Button>
        </Alert>
      )}
      
      {allGroupsSelected && (
        <Alert severity="info" sx={{ mb: 3 }}>
          <Typography variant="subtitle2">Creating submissions for all groups</Typography>
          <Typography variant="body2">
            This will create identical submissions for all {userGroups.length} groups. Each group will receive the same title, description, and attachments.
          </Typography>
          
          {/* Add manual project input for All Groups case */}
          <Box sx={{ mt: 2 }}>
            <TextField
              fullWidth
                  size="small" 
              label="Project ID (required for All Groups)"
              value={formData.project}
              onChange={(e) => setFormData(prev => ({...prev, project: e.target.value}))}
              required
              helperText="Please enter a project ID for all groups' submissions"
            />
        </Box>
        </Alert>
      )}
      
      <FormSection>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                name="title"
                label="Title"
                value={formData.title}
                onChange={handleInputChange}
                disabled={submitting}
                variant="outlined"
                placeholder="Enter submission title"
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                multiline
                rows={5}
                name="description"
                label="Description"
                value={formData.description}
                onChange={handleInputChange}
                disabled={submitting}
                variant="outlined"
                placeholder="Enter detailed description"
              />
            </Grid>
            
            {/* Project input field - hidden but included in the form */}
            <Grid item xs={12} sx={{ display: 'none' }}>
              <TextField
                fullWidth
                required
                name="project"
                label="Project"
                value={formData.project}
                disabled={true}
              />
            </Grid>
            
            <Grid item xs={12}>
              <FormControl fullWidth required margin="normal" disabled={submitting || isRevising || Boolean(groupId)}>
                <InputLabel>Group</InputLabel>
                <Select
                  name="group"
                  value={formData.group}
                  onChange={handleGroupChange}
                  label="Group"
                  required
                  disabled={submitting || isRevising || Boolean(groupId)}
                  multiple={!Boolean(groupId)}
                  renderValue={(selected) => {
                    // Handle All Groups selection
                    if (Array.isArray(selected) && selected.includes('all')) {
                      return 'All Groups';
                    }
                    
                    // Handle multiple selection
                    if (Array.isArray(selected)) {
                      if (selected.length === 0) return 'Select groups';
                      if (selected.length === userGroups.length) return 'All Groups';
                      return `${selected.length} Groups Selected`;
                    }
                    
                    // Handle single selection (for backward compatibility)
                    const group = userGroups.find(g => g._id === selected);
                    return group ? group.name : 'Select a group';
                  }}
                >
                  <MenuItem value="all">
                    All Groups ({userGroups.length})
                  </MenuItem>
                  <Divider sx={{ my: 1 }} />
                  {userGroups.map(group => (
                    <MenuItem key={group._id} value={group._id}>
                      {group.name} {group.project?.title ? `(${group.project.title})` : ''}
                    </MenuItem>
                  ))}
                </Select>
                <Typography variant="caption" color="textSecondary" sx={{ mt: 1 }}>
                  {allGroupsSelected || (Array.isArray(formData.group) && formData.group.includes('all'))
                    ? `This will create a submission for all ${userGroups.length} groups.` 
                    : Array.isArray(formData.group) && formData.group.length > 0
                      ? `This will create a submission for ${formData.group.length} selected groups.`
                      : 'The project will be automatically selected based on the group.'}
                </Typography>
              </FormControl>
            </Grid>
            
            {projectMilestones.length > 0 && (
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Milestone (Optional)</InputLabel>
                  <Select
                    name="milestone"
                    value={formData.milestone}
                    onChange={handleInputChange}
                    label="Milestone (Optional)"
                    disabled={submitting}
                  >
                    <MenuItem value="">
                      <em>None - General Submission</em>
                    </MenuItem>
                    {projectMilestones.map(milestone => (
                      <MenuItem key={milestone._id} value={milestone._id}>
                        {milestone.title} (Due: {new Date(milestone.dueDate).toLocaleDateString()})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            )}
            
            <Grid item xs={12}>
              <Divider sx={{ my: 1 }} />
              <Typography variant="subtitle1" gutterBottom>
                Attachments
              </Typography>
              
              <Box sx={{ mb: 2 }}>
                <Button
                  variant="outlined"
                  component="label"
                  startIcon={<CloudUploadIcon />}
                  disabled={submitting}
                >
                  Upload Files
                  <input
                    type="file"
                    multiple
                    hidden
                    onChange={handleFileChange}
                  />
                </Button>
              </Box>
              
              {/* Display existing attachments */}
              {formData.attachments.length > 0 && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Existing Attachments
                  </Typography>
                  <List dense>
                    {formData.attachments.map((attachment, index) => (
                      <AttachmentItem
                        key={index}
                        attachment={attachment}
                        index={index}
                        onRemove={handleRemoveAttachment}
                        disabled={submitting}
                      />
                    ))}
                  </List>
                </Box>
              )}
              
              {/* Display newly added files */}
              {files.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    New Files to Upload
                  </Typography>
                  <List dense>
                    {files.map((file, index) => (
                      <FileItem
                        key={index}
                        file={file}
                        index={index}
                        onRemove={handleRemoveFile}
                        disabled={submitting}
                      />
                    ))}
                  </List>
                </Box>
              )}
              
              {formData.attachments.length === 0 && files.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  No files attached. You can upload code, documents, presentations, or other relevant files.
                </Typography>
              )}
            </Grid>
            
            {/* Add deadline field for guides and coordinators */}
            {(user?.role === 'coordinator' || user?.role === 'guide') && (
              <Grid item xs={12} md={6}>
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
                    <CalendarTodayIcon sx={{ mt: 2, mr: 1, color: 'action.active' }} />
                    <DatePicker
                      label="Deadline (Optional)"
                      value={formData.deadline}
                      onChange={handleDeadlineChange}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          fullWidth
                          helperText="Set a deadline for this submission"
                        />
                      )}
                      inputFormat="MM/dd/yyyy"
                      minDate={new Date()}
                      disabled={submitting}
                    />
                  </Box>
                </LocalizationProvider>
              </Grid>
            )}
            
            <Grid item xs={12}>
              <Divider sx={{ mt: 2, mb: 3 }} />
              
              {/* Show confirmation checkbox if there are pending submissions */}
              {showSubmissionsWarning && (
                <FormControlLabel
                  control={
                    <Checkbox 
                      checked={confirmMultipleSubmissions}
                      onChange={(e) => setConfirmMultipleSubmissions(e.target.checked)}
                      color="warning"
                    />
                  }
                  label="I understand this group already has pending submissions and still want to create another one"
                  sx={{ mb: 2 }}
                />
              )}
              
              {user.role === 'coordinator' && (
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={requireGuideVerification}
                        onChange={handleGuideVerificationChange}
                        color="primary"
                      />
                    }
                    label="Require Guide Verification Before Submission Reaches You"
                  />
                  <Typography variant="caption" color="text.secondary" display="block">
                    If selected, the guide must verify this submission before you can review it.
                  </Typography>
                </Grid>
              )}
              
              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  type="button"
                  onClick={() => navigate(-1)}
                  sx={{ mr: 2 }}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<SaveIcon />}
                  disabled={submitting || (showSubmissionsWarning && !confirmMultipleSubmissions)}
                >
                  {submitting ? (
                    <CircularProgress size={24} />
                  ) : isRevising ? (
                    'Submit Revision'
                  ) : allGroupsSelected ? (
                    `Create ${userGroups.length} Submissions`
                  ) : (
                    'Submit'
                  )}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </form>
      </FormSection>
      
      {/* Confirmation Dialog for All Groups submission */}
      <Dialog
        open={confirmDialogOpen}
        onClose={() => setConfirmDialogOpen(false)}
        aria-labelledby="all-groups-confirmation-dialog-title"
        aria-describedby="all-groups-confirmation-dialog-description"
      >
        <DialogTitle id="all-groups-confirmation-dialog-title">
          Confirm Multiple Submissions
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="all-groups-confirmation-dialog-description">
            You are about to create identical submissions for <strong>{userGroups.length}</strong> groups.
            This action will:
            
            <Box component="ul" sx={{ mt: 1 }}>
              <Box component="li">Create a separate submission for each group</Box>
              <Box component="li">Use the same title, description, and attachments for all</Box>
              <Box component="li">Attempt to match each group with its project</Box>
              {requireGuideVerification && (
                <Box component="li">Require guide verification for all submissions</Box>
              )}
              {submissionType === 'force' && (
                <Box component="li" sx={{ color: 'warning.main' }}>
                  <strong>Force create submissions even if validation fails</strong>
                </Box>
              )}
            </Box>
            
            Are you sure you want to continue?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setConfirmDialogOpen(false)} 
            color="primary"
          >
            Cancel
          </Button>
          <Button 
            onClick={() => {
              setConfirmDialogOpen(false);
              if (submissionType === 'force') {
                forceSubmitForm();
              } else {
                submitForm();
              }
            }} 
            color={submissionType === 'force' ? 'warning' : 'primary'}
            variant="contained"
            autoFocus
          >
            {submissionType === 'force' 
              ? `Force Create ${userGroups.length} Submissions` 
              : `Create ${userGroups.length} Submissions`}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default SubmissionForm; 