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
  Autocomplete,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  IconButton
} from '@mui/material';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import api from '../../services/api';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import DeleteIcon from '@mui/icons-material/Delete';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PersonIcon from '@mui/icons-material/Person';

const GroupForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector(selectCurrentUser);
  const isEditing = Boolean(id);
  
  // Get project ID from query params if creating a group from a project
  const queryParams = new URLSearchParams(location.search);
  const projectId = queryParams.get('project');
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    guide: '',
    project: projectId || '',
    students: []
  });
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [availableProjects, setAvailableProjects] = useState([]);
  const [availableGuides, setAvailableGuides] = useState([]);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  
  // Fetch necessary data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch available projects
        const projectsResponse = await api.get('/projects?status=approved');
        setAvailableProjects(projectsResponse.data.data);
        
        // Fetch available guides
        const guidesResponse = await api.get('/users/guides');
        setAvailableGuides(guidesResponse.data.data);
        
        // Fetch available students
        const studentsResponse = await api.get('/users/unassigned-students');
        setAvailableStudents(studentsResponse.data.data);
        
        // If editing, fetch group data
        if (isEditing) {
          const groupResponse = await api.get(`/groups/${id}`);
          const group = groupResponse.data.data;
          
          setFormData({
            name: group.name,
            description: group.description || '',
            guide: group.guide?._id || '',
            project: group.project?._id || '',
            students: group.students?.map(student => student._id) || []
          });
          
          setSelectedStudents(group.students || []);
          setSelectedProject(group.project);
        } 
        // If creating from a project, fetch project data
        else if (projectId) {
          const projectResponse = await api.get(`/projects/${projectId}`);
          setSelectedProject(projectResponse.data.data);
        }
        
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch required data');
        setLoading(false);
        console.error('Error fetching data:', err);
      }
    };
    
    fetchData();
  }, [id, isEditing, projectId]);
  
  // Check if user has permission
  useEffect(() => {
    if (user.role !== 'guide' && user.role !== 'coordinator') {
      setError('You do not have permission to create or edit groups');
      navigate('/groups');
    }
  }, [user.role, navigate]);
  
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const handleProjectChange = (e) => {
    const projectId = e.target.value;
    setFormData(prev => ({
      ...prev,
      project: projectId
    }));
    
    // Find the project data
    const project = availableProjects.find(p => p._id === projectId);
    setSelectedProject(project);
  };
  
  const handleStudentSelection = (e) => {
    const studentId = e.target.value;
    
    // Check if student is already selected
    if (formData.students.includes(studentId)) return;
    
    // Find the student from available students
    const student = availableStudents.find(s => s._id === studentId);
    
    // Add to selected students
    setSelectedStudents(prev => [...prev, student]);
    
    // Update form data
    setFormData(prev => ({
      ...prev,
      students: [...prev.students, studentId]
    }));
  };
  
  const handleRemoveStudent = (studentId) => {
    setSelectedStudents(prev => prev.filter(student => student._id !== studentId));
    
    setFormData(prev => ({
      ...prev,
      students: prev.students.filter(id => id !== studentId)
    }));
  };
  
  const validateForm = () => {
    if (!formData.name.trim()) {
      setError('Group name is required');
      return false;
    }
    
    if (!formData.project) {
      setError('Please select a project');
      return false;
    }
    
    if (!formData.guide) {
      setError('Please select a guide');
      return false;
    }
    
    return true;
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setSubmitting(true);
    setError('');
    setSuccess('');
    
    try {
      if (isEditing) {
        await api.put(`/groups/${id}`, formData);
        setSuccess('Group updated successfully');
      } else {
        const response = await api.post('/groups', formData);
        setSuccess('Group created successfully!');
        // Redirect to the new group after a short delay
        setTimeout(() => {
          navigate(`/groups/${response.data.data._id}`);
        }, 2000);
      }
    } catch (err) {
      console.error('Error submitting group:', err);
      if (err.response?.data?.details) {
        // Handle detailed student assignment conflict errors
        const details = err.response.data.details;
        const studentNames = details.map(d => d.name).join(', ');
        
        setError(`${err.response.data.message}: ${studentNames}`);
        
        // Log detailed information for debugging
        console.info('Detailed assignment conflicts:', details);
      } else if (err.response?.data?.incompatibleStudents) {
        // Handle department/class compatibility errors
        const { referenceStudent, incompatibleStudents } = err.response.data;
        const studentNames = incompatibleStudents.map(s => s.name).join(', ');
        
        setError(`All students must be from the same department and class (${referenceStudent.department} - ${referenceStudent.className || referenceStudent.class}). Incompatible: ${studentNames}`);
        
        // Log detailed information for debugging
        console.info('Student compatibility issue:', err.response.data);
      } else {
        setError(err.response?.data?.message || 'Failed to save group');
      }
    } finally {
      setSubmitting(false);
    }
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
          {isEditing ? 'Edit Group' : 'Create New Group'}
        </Typography>
      </Box>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {success && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {success}
        </Alert>
      )}
      
      <Paper sx={{ p: 3 }}>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                label="Group Name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                variant="outlined"
                disabled={submitting}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                variant="outlined"
                multiline
                rows={3}
                disabled={submitting}
                helperText="Optional description for the group"
              />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <FormControl fullWidth required>
                <InputLabel>Project</InputLabel>
                <Select
                  name="project"
                  value={formData.project}
                  onChange={handleProjectChange}
                  label="Project"
                  disabled={submitting || Boolean(projectId)}
                >
                  <MenuItem value="">
                    <em>Select a project</em>
                  </MenuItem>
                  {availableProjects.map(project => (
                    <MenuItem key={project._id} value={project._id}>
                      {project.title}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <FormControl fullWidth required>
                <InputLabel>Guide</InputLabel>
                <Select
                  name="guide"
                  value={formData.guide}
                  onChange={handleInputChange}
                  label="Guide"
                  disabled={submitting}
                >
                  <MenuItem value="">
                    <em>Select a guide</em>
                  </MenuItem>
                  {availableGuides.map(guide => (
                    <MenuItem key={guide._id} value={guide._id}>
                      {guide.name} - {guide.department}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            {selectedProject && (
              <Grid item xs={12}>
                <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
                  <Typography variant="subtitle1" gutterBottom>
                    Selected Project
                  </Typography>
                  <Typography variant="h6" color="primary" gutterBottom>
                    {selectedProject.title}
                  </Typography>
                  <Typography variant="body2" paragraph>
                    {selectedProject.description?.substring(0, 200)}
                    {selectedProject.description?.length > 200 ? '...' : ''}
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selectedProject.domain && (
                      <Chip label={selectedProject.domain} size="small" />
                    )}
                    {selectedProject.technologies?.map((tech, index) => (
                      <Chip key={index} label={tech} size="small" variant="outlined" />
                    ))}
                  </Box>
                </Paper>
              </Grid>
            )}
            
            <Grid item xs={12}>
              <Divider sx={{ my: 1 }} />
              <Typography variant="subtitle1" gutterBottom>
                Add Students to Group
              </Typography>
              
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <FormControl fullWidth sx={{ mr: 1 }}>
                  <InputLabel>Add Student</InputLabel>
                  <Select
                    value=""
                    onChange={handleStudentSelection}
                    label="Add Student"
                    disabled={submitting}
                    displayEmpty
                  >
                    <MenuItem value="" disabled>
                      <em>Select student to add</em>
                    </MenuItem>
                    {availableStudents
                      .filter(student => !formData.students.includes(student._id))
                      .map(student => (
                        <MenuItem key={student._id} value={student._id}>
                          {student.name} - {student.department} ({student.class})
                        </MenuItem>
                      ))
                    }
                  </Select>
                </FormControl>
                <Button
                  variant="contained"
                  disabled={submitting || availableStudents.filter(student => !formData.students.includes(student._id)).length === 0}
                  startIcon={<PersonAddIcon />}
                >
                  Add
                </Button>
              </Box>
              
              <Paper variant="outlined" sx={{ mt: 2, maxHeight: 300, overflow: 'auto' }}>
                {selectedStudents.length > 0 ? (
                  <List>
                    {selectedStudents.map(student => (
                      <ListItem
                        key={student._id}
                        secondaryAction={
                          <IconButton 
                            edge="end" 
                            aria-label="delete" 
                            onClick={() => handleRemoveStudent(student._id)}
                            disabled={submitting}
                          >
                            <DeleteIcon />
                          </IconButton>
                        }
                        divider
                      >
                        <ListItemAvatar>
                          <Avatar>
                            <PersonIcon />
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={student.name}
                          secondary={`${student.department} • ${student.class}`}
                        />
                      </ListItem>
                    ))}
                  </List>
                ) : (
                  <Box sx={{ p: 2, textAlign: 'center' }}>
                    <Typography color="text.secondary">
                      No students added yet
                    </Typography>
                  </Box>
                )}
              </Paper>
            </Grid>
            
            <Grid item xs={12}>
              <Divider sx={{ mt: 2, mb: 3 }} />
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
                  disabled={submitting}
                >
                  {submitting ? (
                    <CircularProgress size={24} />
                  ) : isEditing ? (
                    'Update Group'
                  ) : (
                    'Create Group'
                  )}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </form>
      </Paper>
    </Box>
  );
};

export default GroupForm; 