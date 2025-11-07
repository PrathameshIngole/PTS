import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Grid,
  Chip,
  CircularProgress,
  Alert,
  Divider,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  FormHelperText,
  List,
  ListItem,
  ListItemText
} from '@mui/material';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  createProject,
  updateProject,
  fetchProjectById,
  selectCurrentProject,
  selectProjectsStatus,
  selectProjectsError
} from '../../redux/slices/projectSlice';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import userService from '../../services/userService';
import { ArrowBack as ArrowBackIcon, Save as SaveIcon } from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import SafeAutocomplete from '../../components/common/SafeAutocomplete';

// eslint-disable-next-line no-unused-vars
const DOMAINS = [
  'Web Development',
  'Mobile Application',
  'Machine Learning',
  'Artificial Intelligence',
  'Internet of Things',
  'Blockchain',
  'Cloud Computing',
  'Data Science',
  'Cybersecurity',
  'Embedded Systems',
  'Robotics',
  'Augmented Reality',
  'Virtual Reality',
  'Game Development'
];

// eslint-disable-next-line no-unused-vars
const COMMON_TECHNOLOGIES = [
  'React', 'Angular', 'Vue', 'Node.js', 'Express', 'Django',
  'Flask', 'Spring Boot', 'Laravel', 'ASP.NET',
  'React Native', 'Flutter', 'Swift', 'Kotlin',
  'Python', 'Java', 'JavaScript', 'TypeScript', 'C#', 'C++',
  'TensorFlow', 'PyTorch', 'Scikit-learn', 'Pandas',
  'AWS', 'Azure', 'Google Cloud', 'Docker', 'Kubernetes',
  'MongoDB', 'MySQL', 'PostgreSQL', 'Firebase'
];

const ProjectForm = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const currentProject = useSelector(selectCurrentProject);
  const status = useSelector(selectProjectsStatus);
  const errorState = useSelector(selectProjectsError);
  
  const currentUser = useSelector(selectCurrentUser);
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    objectives: '',
    requirements: '',
    technologies: '',
    category: '',
    status: 'pending',
    startDate: new Date(),
    endDate: new Date(new Date().setMonth(new Date().getMonth() + 6)), // Default to 6 months from now
    maxGroups: 1,
    maxStudentsPerGroup: 4,
    initialGroupMembers: [], // Add initial group members field
    guide: '', // Add guide field
    coordinator: '' // Add coordinator field with null check
  });
  
  // Loading and error states
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  
  // Guide search state
  const [guideOptions, setGuideOptions] = useState([]);
  const [guideSearchLoading, setGuideSearchLoading] = useState(false);
  const [selectedGuide, setSelectedGuide] = useState(null);
  
  // Student search state
  const [studentOptions, setStudentOptions] = useState([]);
  const [studentSearchLoading, setStudentSearchLoading] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  
  // Coordinator search state
  const [coordinatorOptions, setCoordinatorOptions] = useState([]);
  const [coordinatorSearchLoading, setCoordinatorSearchLoading] = useState(false);
  const [selectedCoordinator, setSelectedCoordinator] = useState(null);
  
  // Validation errors
  const [errors, setErrors] = useState({});
  
  // Fetch project data if in edit mode
  useEffect(() => {
    if (isEditMode && id) {
      dispatch(fetchProjectById(id));
    }
  }, [dispatch, isEditMode, id]);
  
  // Populate form with project data when editing
  useEffect(() => {
    if (isEditMode && currentProject) {
      setFormData({
        title: currentProject.title || '',
        description: currentProject.description || '',
        objectives: currentProject.objectives || '',
        requirements: currentProject.requirements || '',
        technologies: currentProject.technologies 
          ? Array.isArray(currentProject.technologies) 
            ? currentProject.technologies.join(',') 
            : currentProject.technologies
          : '',
        category: currentProject.category || '',
        status: currentProject.status || 'pending',
        startDate: currentProject.startDate ? new Date(currentProject.startDate) : new Date(),
        endDate: currentProject.endDate ? new Date(currentProject.endDate) : new Date(new Date().setMonth(new Date().getMonth() + 6)),
        maxGroups: currentProject.maxGroups || 5,
        maxStudentsPerGroup: currentProject.maxStudentsPerGroup || 4,
        initialGroupMembers: currentProject.initialGroupMembers || [],
        guide: currentProject.guide ? currentProject.guide._id : '',
        coordinator: currentProject.coordinator ? currentProject.coordinator._id : ''
      });
      
      // Set selected guide if present
      if (currentProject.guide) {
        setSelectedGuide({
          _id: currentProject.guide._id,
          name: currentProject.guide.name,
          email: currentProject.guide.email
        });
      }
      
      // Set selected coordinator if present
      if (currentProject.coordinator) {
        setSelectedCoordinator({
          _id: currentProject.coordinator._id,
          name: currentProject.coordinator.name,
          email: currentProject.coordinator.email
        });
      }
    }
  }, [isEditMode, currentProject]);
  
  // Set current user as guide if they are a guide (for new projects)
  useEffect(() => {
    if (!isEditMode && currentUser && currentUser.role === 'guide') {
      // Update form data
      setFormData(prev => ({
        ...prev,
        guide: currentUser.id
      }));
      
      // Set selected guide
      setSelectedGuide({
        _id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email
      });
    }
  }, [currentUser, isEditMode]);
  
  // Set coordinator if user is a coordinator
  useEffect(() => {
    if (currentUser && currentUser.role === 'coordinator') {
      setFormData(prev => ({
        ...prev,
        coordinator: currentUser.id
      }));
      
      setSelectedCoordinator({
        _id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email
      });
    }
  }, [currentUser]);
  
  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear validation error when field is being edited
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };
  
  // Handle date changes
  const handleDateChange = (field) => (date) => {
    setFormData(prev => ({
      ...prev,
      [field]: date
    }));
    
    // Clear validation error when field is being edited
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };
  
  // Search for guides
  const searchGuides = async (searchQuery) => {
    if (!searchQuery || searchQuery.length < 2) {
      setGuideOptions([]);
      return;
    }
    
    setGuideSearchLoading(true);
    try {
      const response = await userService.searchGuides(searchQuery);
      setGuideOptions(response.data.data || []);
    } catch (error) {
      console.error('Error searching guides:', error);
    } finally {
      setGuideSearchLoading(false);
    }
  };
  
  // Handle guide selection
  const handleGuideChange = (event, newValue) => {
    setSelectedGuide(newValue);
    setFormData(prev => ({
      ...prev,
      guide: newValue ? newValue._id : ''
    }));
  };
  
  // Search for students
  const searchStudents = async (searchQuery) => {
    if (!searchQuery || searchQuery.length < 2) {
      setStudentOptions([]);
      return;
    }
    
    setStudentSearchLoading(true);
    try {
      const response = await userService.searchStudents(searchQuery);
      setStudentOptions(response.data.data || []);
    } catch (error) {
      console.error('Error searching students:', error);
    } finally {
      setStudentSearchLoading(false);
    }
  };
  
  // Search for coordinators
  const searchCoordinators = async (searchQuery) => {
    if (!searchQuery || searchQuery.length < 2) {
      setCoordinatorOptions([]);
      return;
    }
    
    setCoordinatorSearchLoading(true);
    try {
      const response = await userService.searchCoordinators(searchQuery);
      setCoordinatorOptions(response.data.data || []);
    } catch (error) {
      console.error('Error searching coordinators:', error);
    } finally {
      setCoordinatorSearchLoading(false);
    }
  };
  
  // Handle student selection
  const handleStudentChange = (event, newValue) => {
    setSelectedStudent(newValue);
    
    if (newValue && !formData.initialGroupMembers.some(member => 
      typeof member === 'object' ? member._id === newValue._id : member === newValue.email
    )) {
      setFormData(prev => ({
        ...prev,
        initialGroupMembers: [...prev.initialGroupMembers, newValue]
      }));
    }
    
    // Reset selection after adding
    setSelectedStudent(null);
  };
  
  // Handle coordinator selection
  const handleCoordinatorChange = (event, newValue) => {
    setSelectedCoordinator(newValue);
    setFormData(prev => ({
      ...prev,
      coordinator: newValue ? newValue._id : ''
    }));
  };
  
  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form data
    const isValid = validateForm();
    if (!isValid) {
      // Scroll to the submit button where the error will be displayed
      const submitButton = document.getElementById('submit-project-button');
      if (submitButton) {
        submitButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return; // Don't proceed if validation fails
    }
    
    setFormError(''); // Clear previous form errors
    
    // Process form data to ensure technologies is an array
    const processedData = { ...formData };
    
    // Convert technologies string to array
    if (typeof processedData.technologies === 'string') {
      processedData.technologies = processedData.technologies
        .split(',')
        .map(tech => tech.trim())
        .filter(tech => tech !== '');
    }
    
    setLoading(true);
    
    try {
      if (isEditMode) {
        const resultAction = await dispatch(updateProject({
          id,
          projectData: processedData
        }));
        
        if (updateProject.fulfilled.match(resultAction)) {
          navigate(`/projects/${id}`);
        } else if (updateProject.rejected.match(resultAction)) {
          // Handle the error but stay on the page
          console.error('Failed to update project:', resultAction.payload);
          // Error is already set in Redux state
          // Scroll to the submit button where the error will be displayed
          const submitButton = document.getElementById('submit-project-button');
          if (submitButton) {
            submitButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      } else {
        const resultAction = await dispatch(createProject(processedData));
        
        if (createProject.fulfilled.match(resultAction)) {
          navigate(`/projects/${resultAction.payload.data.id}`);
        } else if (createProject.rejected.match(resultAction)) {
          // Handle the error but stay on the page
          console.error('Failed to create project:', resultAction.payload);
          
          // Scroll to the submit button where the error will be displayed
          const submitButton = document.getElementById('submit-project-button');
          if (submitButton) {
            submitButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      setFormError('An unexpected error occurred while saving the project');
      // Scroll to the submit button where the error will be displayed
      const submitButton = document.getElementById('submit-project-button');
      if (submitButton) {
        submitButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } finally {
      setLoading(false);
    }
  };
  
  // Add or update form validation function
  const validateForm = () => {
    const newErrors = {};
    
    // Check required fields
    if (!formData.title) newErrors.title = 'Title is required';
    if (!formData.description) newErrors.description = 'Description is required';
    if (!formData.category) newErrors.category = 'Category is required';
    
    // Validate dates
    if (!formData.startDate) {
      newErrors.startDate = 'Start date is required';
    }
    
    if (!formData.endDate) {
      newErrors.endDate = 'End date is required';
    } else if (formData.endDate < formData.startDate) {
      newErrors.endDate = 'End date must be after start date';
    }
    
    // Validate numbers
    if (formData.maxGroups <= 0) {
      newErrors.maxGroups = 'Maximum groups must be at least 1';
    }
    
    if (formData.maxStudentsPerGroup <= 0) {
      newErrors.maxStudentsPerGroup = 'Maximum students per group must be at least 1';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  // Add a function to handle technology deletion
  const handleDeleteTech = (index) => {
    if (Array.isArray(formData.technologies)) {
      // If technologies is an array, remove the item at the given index
      const newTechnologies = [...formData.technologies];
      newTechnologies.splice(index, 1);
      setFormData({
        ...formData,
        technologies: newTechnologies
      });
    } else if (typeof formData.technologies === 'string') {
      // If technologies is a string, split it, remove the item, and join it back
      const techArray = formData.technologies.split(',');
      techArray.splice(index, 1);
      setFormData({
        ...formData,
        technologies: techArray.join(',')
      });
    }
  };
  
  // Add a function to handle member deletion
  const handleDeleteMember = (index) => {
    const updatedMembers = [...formData.initialGroupMembers];
    updatedMembers.splice(index, 1);
    setFormData({
      ...formData,
      initialGroupMembers: updatedMembers
    });
  };
  
  // Add loading state for currentUser
  if (!currentUser) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  
  // Loading state for project data
  if (isEditMode && status === 'loading' && !currentProject) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  
  // eslint-disable-next-line no-unused-vars
  const isLoading = loading || status === 'loading';
  
  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Button
          component={Link}
          to={isEditMode ? `/projects/${id}` : '/projects'}
          sx={{ mr: 2 }}
          startIcon={<ArrowBackIcon />}
        >
          Back
        </Button>
        <Typography variant="h4">
          {isEditMode ? 'Edit Project' : 'Create New Project'}
        </Typography>
      </Box>
      
      <Paper sx={{ p: 3 }}>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            {/* Basic Information */}
            <Grid item xs={12}>
              <Typography variant="h6">Basic Information</Typography>
              <Divider sx={{ my: 1, mb: 2 }} />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                label="Project Title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                fullWidth
                required
                error={Boolean(errors.title)}
                helperText={errors.title}
              />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <FormControl fullWidth required error={Boolean(errors.category)}>
                <InputLabel id="status-filter-label">Category</InputLabel>
                <Select
                  labelId="status-filter-label"
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  label="Category"
                >
                  <MenuItem value="Web Development">Web Development</MenuItem>
                  <MenuItem value="Mobile App">Mobile App</MenuItem>
                  <MenuItem value="Machine Learning">Machine Learning</MenuItem>
                  <MenuItem value="Data Analysis">Data Analysis</MenuItem>
                  <MenuItem value="IoT">IoT</MenuItem>
                  <MenuItem value="Blockchain">Blockchain</MenuItem>
                  <MenuItem value="Game Development">Game Development</MenuItem>
                  <MenuItem value="Research">Research</MenuItem>
                  <MenuItem value="Other">Other</MenuItem>
                </Select>
                {errors.category && <FormHelperText>{errors.category}</FormHelperText>}
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <FormControl fullWidth required>
                <InputLabel>Status</InputLabel>
                <Select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  label="Status"
                >
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="completed">Completed</MenuItem>
                  <MenuItem value="archived">Archived</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <SafeAutocomplete
                id="guide-select"
                options={guideOptions}
                loading={guideSearchLoading}
                getOptionLabel={(option) => `${option.name} (${option.email})`}
                value={selectedGuide}
                onChange={handleGuideChange}
                onInputChange={(event, newInputValue) => {
                  searchGuides(newInputValue);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Project Guide"
                    variant="outlined"
                    placeholder="Search for a guide..."
                    helperText="Type at least 2 characters to search"
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {guideSearchLoading ? <CircularProgress color="inherit" size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
              />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <SafeAutocomplete
                id="coordinator-select"
                options={coordinatorOptions}
                loading={coordinatorSearchLoading}
                getOptionLabel={(option) => `${option.name} (${option.email})`}
                value={selectedCoordinator}
                onChange={handleCoordinatorChange}
                onInputChange={(event, newInputValue) => {
                  searchCoordinators(newInputValue);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Project Coordinator"
                    variant="outlined"
                    placeholder="Search for a coordinator..."
                    helperText="Type at least 2 characters to search"
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {coordinatorSearchLoading ? <CircularProgress color="inherit" size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                fullWidth
                multiline
                rows={4}
                required
                error={Boolean(errors.description)}
                helperText={errors.description}
              />
            </Grid>
            
            {/* Project Details */}
            <Grid item xs={12}>
              <Typography variant="h6" sx={{ mt: 2 }}>Project Details</Typography>
              <Divider sx={{ my: 1, mb: 2 }} />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                label="Objectives"
                name="objectives"
                value={formData.objectives}
                onChange={handleInputChange}
                fullWidth
                multiline
                rows={3}
                placeholder="List the main objectives of this project"
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                label="Requirements"
                name="requirements"
                value={formData.requirements}
                onChange={handleInputChange}
                fullWidth
                multiline
                rows={3}
                placeholder="Specify any requirements or prerequisites for this project"
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                label="Technologies"
                name="technologies"
                value={formData.technologies}
                onChange={handleInputChange}
                fullWidth
                placeholder="Enter technologies separated by commas (e.g., React, Node.js, MongoDB)"
                helperText="Enter technologies separated by commas"
              />
              
              {/* Technologies chips display */}
              <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap' }}>
                {Array.isArray(formData.technologies) 
                  ? formData.technologies.map((tech, index) => (
                      <Chip 
                        key={index} 
                        label={tech.trim()} 
                        onDelete={() => handleDeleteTech(index)} 
                        color="primary" 
                        size="small" 
                        sx={{ mr: 0.5, mb: 0.5 }} 
                      />
                    ))
                  : formData.technologies && typeof formData.technologies === 'string'
                    ? formData.technologies.split(',')
                        .filter(tech => tech.trim() !== '')
                        .map((tech, index) => (
                          <Chip 
                            key={index} 
                            label={tech.trim()} 
                            onDelete={() => handleDeleteTech(index)} 
                            color="primary" 
                            size="small" 
                            sx={{ mr: 0.5, mb: 0.5 }} 
                          />
                        ))
                    : null}
              </Box>
            </Grid>
            
            {/* Timeline and Capacity */}
            <Grid item xs={12}>
              <Typography variant="h6" sx={{ mt: 2 }}>Timeline and Capacity</Typography>
              <Divider sx={{ my: 1, mb: 2 }} />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <LocalizationProvider dateAdapter={AdapterDateFns}>
                <DatePicker
                  label="Start Date"
                  value={formData.startDate}
                  onChange={handleDateChange('startDate')}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      required: true,
                      error: Boolean(errors.startDate),
                      helperText: errors.startDate
                    }
                  }}
                />
              </LocalizationProvider>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <LocalizationProvider dateAdapter={AdapterDateFns}>
                <DatePicker
                  label="End Date"
                  value={formData.endDate}
                  onChange={handleDateChange('endDate')}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      required: true,
                      error: Boolean(errors.endDate),
                      helperText: errors.endDate
                    }
                  }}
                  minDate={formData.startDate}
                />
              </LocalizationProvider>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <TextField
                label="Maximum Groups"
                name="maxGroups"
                type="number"
                value={formData.maxGroups}
                onChange={handleInputChange}
                fullWidth
                required
                inputProps={{ min: 1 }}
                error={Boolean(errors.maxGroups)}
                helperText={errors.maxGroups || "Maximum number of groups that can work on this project"}
              />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <TextField
                label="Maximum Students per Group"
                name="maxStudentsPerGroup"
                type="number"
                value={formData.maxStudentsPerGroup}
                onChange={handleInputChange}
                fullWidth
                required
                inputProps={{ min: 1 }}
                error={Boolean(errors.maxStudentsPerGroup)}
                helperText={errors.maxStudentsPerGroup || "Maximum number of students per group"}
              />
            </Grid>
            
            {/* Initial Group Members Section */}
            <Grid item xs={12}>
              <Typography variant="h6" sx={{ mt: 2 }}>Initial Group Members</Typography>
              <Divider sx={{ my: 1, mb: 2 }} />
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Add initial members for the first group. You can add more members later.
              </Typography>
            </Grid>
            
            <Grid item xs={12}>
              <SafeAutocomplete
                id="student-select"
                options={studentOptions}
                loading={studentSearchLoading}
                getOptionLabel={(option) => `${option.name} (${option.email})`}
                value={selectedStudent}
                onChange={handleStudentChange}
                onInputChange={(event, newInputValue) => {
                  searchStudents(newInputValue);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Search Students"
                    variant="outlined"
                    placeholder="Search by name or email..."
                    helperText="Type at least 2 characters to search"
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {studentSearchLoading ? <CircularProgress color="inherit" size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
              />
            </Grid>
            
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                {formData.initialGroupMembers.map((member, index) => (
                  <Chip
                    key={index}
                    label={typeof member === 'object' ? `${member.name} (${member.email})` : member}
                    onDelete={() => handleDeleteMember(index)}
                    color="primary"
                    variant="outlined"
                    sx={{ m: 0.5 }}
                  />
                ))}
              </Box>
            </Grid>
            
            {/* Submit Button */}
            <Grid item xs={12} sx={{ mt: 2 }}>
              {errorState && (
                <Alert severity="error" sx={{ mb: 3 }}>
                  {typeof errorState === 'string' 
                    ? errorState 
                    : (typeof errorState.message === 'string' ? errorState.message : 'An error occurred')}
                  
                  {/* Display detailed error information for student assignment conflicts */}
                  {errorState && errorState.details && (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                        Students already assigned to groups:
                      </Typography>
                      <List dense>
                        {errorState.details.map((student, index) => (
                          <ListItem key={index}>
                            <ListItemText
                              primary={student.name}
                              secondary={
                                <>
                                  <Typography component="span" variant="body2">
                                    Assigned to: {student.assignments.map(a => `${a.group} (${a.project})`).join(', ')}
                                  </Typography>
                                </>
                              }
                            />
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  )}
                  
                  {/* Display detailed error information for department/class compatibility issues */}
                  {errorState && errorState.incompatibleStudents && (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                        Incompatible students (different department or class):
                      </Typography>
                      {errorState.referenceStudent ? (
                        <Typography variant="body2">
                          All students must be from the same department and class as {errorState.referenceStudent.name}: {' '}
                          {errorState.referenceStudent.department} - {errorState.referenceStudent.className || errorState.referenceStudent.class}
                        </Typography>
                      ) : (
                        <Typography variant="body2">
                          All students must be from the same class.
                        </Typography>
                      )}
                      <List dense>
                        {errorState.incompatibleStudents.map((student, index) => (
                          <ListItem key={index}>
                            <ListItemText
                              primary={student.name}
                              secondary={
                                <>
                                  <Typography component="span" variant="body2">
                                    {student.department || 'No department'} - {student.className || student.class || 'No class'}
                                  </Typography>
                                </>
                              }
                            />
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  )}
                </Alert>
              )}
              
              {formError && (
                <Alert severity="error" sx={{ mb: 3 }}>
                  {formError}
                </Alert>
              )}

              <Button
                type="submit"
                variant="contained"
                color="primary"
                size="large"
                startIcon={<SaveIcon />}
                disabled={isLoading}
                sx={{ minWidth: 150 }}
                id="submit-project-button"
              >
                {isLoading ? (
                  <>
                    <CircularProgress size={24} sx={{ mr: 1 }} />
                    Saving...
                  </>
                ) : isEditMode ? 'Update Project' : 'Create Project'}
              </Button>
              
              <Button
                component={Link}
                to={isEditMode ? `/projects/${id}` : '/projects'}
                variant="outlined"
                sx={{ ml: 2 }}
              >
                Cancel
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>
    </Box>
  );
};

export default ProjectForm; 