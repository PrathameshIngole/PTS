import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Container,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  CircularProgress,
  Alert,
  Snackbar,
  Grid,
  Divider,
  IconButton,
  Card,
  CardContent,
  Autocomplete
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import api from '../../services/api';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import PersonIcon from '@mui/icons-material/Person';

const StudentForm = () => {
  const { formId } = useParams();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  
  const [form, setForm] = useState(null);
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });
  const [studentSuggestions, setStudentSuggestions] = useState([]);
  const [searchTimeout, setSearchTimeout] = useState(null);
  
  const fetchForm = useCallback(async () => {
    try {
      setLoading(true);
      
      // Fetch form details
      const formResponse = await api.get(`/forms/${formId}`);
      setForm(formResponse.data.data);
      
      // Initialize form data with empty values
      const initialData = {};
      formResponse.data.data.fields.forEach(field => {
        if (field.type === 'array') {
          // Initialize with three empty team members instead of just one
          initialData[field.name] = [{}, {}, {}]; // Initialize with 3 empty team members
        } else {
          initialData[field.name] = '';
        }
      });
      
      // Initialize with current user's data if available
      if (user) {
        initialData.groupLeaderName = user.name || '';
        initialData.groupLeaderEmail = user.email || '';
      }
      
      setFormData(initialData);
      
      setLoading(false);
    } catch (err) {
      console.error('Error fetching form:', err);
      setError(err.response?.data?.error || 'Failed to fetch form');
      setLoading(false);
    }
  }, [formId, user]);
  
  const fetchStudentList = useCallback(async () => {
    try {
      console.log('Fetching student list for suggestions...');
      // Use the dedicated student search endpoint that doesn't require admin privileges
      const response = await api.get('/api/users/students');
      
      if (response.data && response.data.data) {
        console.log(`Loaded ${Array.isArray(response.data.data) ? response.data.data.length : 
          (response.data.data.all ? response.data.data.all.length : 0)} students for suggestions`);
        
        let studentData = [];
        
        // Handle both array format and object format with nested arrays
        if (Array.isArray(response.data.data)) {
          studentData = response.data.data;
        } else if (response.data.data.all && Array.isArray(response.data.data.all)) {
          studentData = response.data.data.all;
        }
        
        const formattedStudents = studentData.map(student => ({
          id: student._id,
          name: student.name || 'Unnamed Student',
          email: student.email,
          department: student.department,
          class: student.class,
          rollNumber: student.rollNumber
        }));
        
        setStudentSuggestions(formattedStudents);
      }
    } catch (err) {
      console.error('Error fetching student list:', err);
      // Try a more targeted search approach as fallback
      try {
        console.log('Trying fallback method to fetch students...');
        const response = await api.get('/api/forms/users/search?email=');
        
        if (response.data && response.data.data) {
          const formattedStudents = response.data.data.map(student => ({
            id: student._id,
            name: student.name || 'Unnamed Student',
            email: student.email,
            department: student.department,
            class: student.class,
            rollNumber: student.rollNumber
          }));
          
          setStudentSuggestions(formattedStudents);
          console.log(`Loaded ${formattedStudents.length} students using fallback method`);
        }
      } catch (fallbackErr) {
        console.error('Fallback method also failed:', fallbackErr);
      }
    }
  }, []);
  
  useEffect(() => {
    fetchForm();
    fetchStudentList();
  }, [formId, fetchForm, fetchStudentList]);
  
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    
    // Clear error when user types
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: ''
      });
    }
  };
  
  const handleStudentSearch = async (email, arrayName, index) => {
    // Clear any existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    // Set a new timeout to prevent too many API calls
    const timeout = setTimeout(async () => {
      if (!email || email.length < 3) return;
      
      try {
        console.log(`Searching for student with email: ${email}`);
        // First check against our loaded suggestions
        const matchingSuggestion = studentSuggestions.find(
          student => student.email.toLowerCase().includes(email.toLowerCase())
        );
        
        if (matchingSuggestion) {
          console.log('Found matching student in cached suggestions', matchingSuggestion);
          // Use the matching suggestion
          handleArrayFieldChange(arrayName, index, 'name', matchingSuggestion.name);
          handleArrayFieldChange(arrayName, index, 'rollNumber', matchingSuggestion.rollNumber || '');
          handleArrayFieldChange(arrayName, index, 'studentId', matchingSuggestion.id);
          return;
        }
        
        // If not found in our cached suggestions, try API
        console.log('Making API call to search for student');
        const response = await api.get(`/api/forms/users/search?email=${email}`);
        
        if (response.data && response.data.data && response.data.data.length > 0) {
          const student = response.data.data[0];
          console.log('Found student via API:', student);
          
          // Auto-fill other fields based on found student
          handleArrayFieldChange(arrayName, index, 'name', student.name);
          handleArrayFieldChange(arrayName, index, 'rollNumber', student.rollNumber || '');
          handleArrayFieldChange(arrayName, index, 'studentId', student._id);
        } else {
          console.log('No matching student found');
        }
      } catch (err) {
        console.error('Error searching for student:', err);
        // Try a more generic search if the specific search fails
        try {
          const response = await api.get(`/api/users/students/search?query=${email}`);
          
          if (response.data && response.data.data && response.data.data.length > 0) {
            const matchingStudent = response.data.data[0];
            
            if (matchingStudent) {
              handleArrayFieldChange(arrayName, index, 'name', matchingStudent.name);
              handleArrayFieldChange(arrayName, index, 'rollNumber', matchingStudent.rollNumber || '');
              handleArrayFieldChange(arrayName, index, 'studentId', matchingStudent._id);
            }
          }
        } catch (fallbackErr) {
          console.error('Fallback search also failed:', fallbackErr);
        }
      }
    }, 500);
    
    setSearchTimeout(timeout);
  };
  
  const handleArrayFieldChange = (arrayName, index, fieldName, value) => {
    const updatedArray = [...(formData[arrayName] || [])];
    
    if (!updatedArray[index]) {
      updatedArray[index] = {};
    }
    
    updatedArray[index][fieldName] = value;
    
    setFormData({
      ...formData,
      [arrayName]: updatedArray
    });
    
    // Clear error
    if (errors[`${arrayName}[${index}].${fieldName}`]) {
      const newErrors = { ...errors };
      delete newErrors[`${arrayName}[${index}].${fieldName}`];
      setErrors(newErrors);
    }
    
    // If this is an email field, try to auto-complete other fields
    if (fieldName === 'email') {
      handleStudentSearch(value, arrayName, index);
    }
  };
  
  const handleAutocompleteChange = (arrayName, index, fieldName, newValue) => {
    console.log('Autocomplete selection:', newValue);
    const updatedArray = [...(formData[arrayName] || [])];
    
    if (!updatedArray[index]) {
      updatedArray[index] = {};
    }
    
    // If a student is selected from autocomplete
    if (newValue) {
      updatedArray[index] = {
        ...updatedArray[index],
        email: newValue.email,
        name: newValue.name,
        studentId: newValue.id || newValue._id,
        rollNumber: newValue.rollNumber || ''
      };
      
      console.log('Updated team member data:', updatedArray[index]);
    } else {
      // If the field is cleared
      updatedArray[index][fieldName] = '';
    }
    
    setFormData({
      ...formData,
      [arrayName]: updatedArray
    });
    
    // Clear any errors
    const newErrors = { ...errors };
    Object.keys(newErrors).forEach(key => {
      if (key.startsWith(`${arrayName}[${index}]`)) {
        delete newErrors[key];
      }
    });
    setErrors(newErrors);
  };
  
  const addArrayItem = (arrayName) => {
    const updatedArray = [...(formData[arrayName] || []), {}];
    setFormData({
      ...formData,
      [arrayName]: updatedArray
    });
  };
  
  const removeArrayItem = (arrayName, index) => {
    const updatedArray = [...(formData[arrayName] || [])];
    updatedArray.splice(index, 1);
    
    // Always keep at least one item
    if (updatedArray.length === 0) {
      updatedArray.push({});
    }
    
    setFormData({
      ...formData,
      [arrayName]: updatedArray
    });
    
    // Remove errors for this item
    const newErrors = { ...errors };
    Object.keys(newErrors).forEach(key => {
      if (key.startsWith(`${arrayName}[${index}]`)) {
        delete newErrors[key];
      }
    });
    setErrors(newErrors);
  };
  
  const validateForm = () => {
    const newErrors = {};
    let isValid = true;
    
    // Validate each required field
    form.fields.forEach(field => {
      if (field.type === 'array') {
        // Validate array items
        const array = formData[field.name] || [];
        
        if (field.required && array.length === 0) {
          newErrors[field.name] = `At least one ${field.label} is required`;
          isValid = false;
        }
        
        // Validate each item in the array
        array.forEach((item, index) => {
          if (field.arrayFields) {
            field.arrayFields.forEach(arrayField => {
              if (arrayField.required && (!item || !item[arrayField.name])) {
                newErrors[`${field.name}[${index}].${arrayField.name}`] = `${arrayField.label} is required`;
                isValid = false;
              }
            });
          }
        });
      } else if (field.required && !formData[field.name]) {
        // Regular field validation
        newErrors[field.name] = `${field.label} is required`;
        isValid = false;
      }
    });
    
    setErrors(newErrors);
    return isValid;
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    try {
      setSubmitting(true);
      
      // Format the data for submission
      const preferredDomain = formData.preferredDomain;
      const projectName = formData.projectName;
      const projectDescription = formData.projectDescription;
      
      // Create an array of students with the group leader first
      const students = [
        {
          name: formData.groupLeaderName,
          email: formData.groupLeaderEmail,
          rollNumber: formData.groupLeaderRollNumber,
          isGroupLeader: true,
          studentId: user?._id  // Use current user ID if available
        }
      ];
      
      // Add team members - make sure we only include those with both name and email
      if (formData.teamMembers && formData.teamMembers.length) {
        formData.teamMembers.forEach(member => {
          if (member.email && member.name) {
            students.push({
              ...member,
              isGroupLeader: false
            });
          }
        });
      }
      
      console.log('Submitting form with students:', students);
      
      // Submit the form response
      await api.post(`/forms/${formId}/responses`, {
        students,
        preferredDomain,
        projectName,
        projectDescription,
        formData
      });
      
      setSubmitting(false);
      setSnackbar({
        open: true,
        message: 'Form submitted successfully',
        severity: 'success'
      });
      
      // Redirect to the dashboard after a short delay
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    } catch (err) {
      console.error('Error submitting form:', err);
      setSubmitting(false);
      setSnackbar({
        open: true,
        message: err.response?.data?.error || 'Failed to submit form',
        severity: 'error'
      });
    }
  };
  
  const handleCloseSnackbar = () => {
    setSnackbar({
      ...snackbar,
      open: false
    });
  };
  
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  
  if (error) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="error">{error}</Alert>
        <Button 
          variant="contained" 
          color="primary" 
          onClick={() => navigate(-1)} 
          sx={{ mt: 2 }}
        >
          Go Back
        </Button>
      </Container>
    );
  }
  
  if (!form) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="warning">Form not found</Alert>
        <Button 
          variant="contained" 
          color="primary" 
          onClick={() => navigate('/forms')} 
          sx={{ mt: 2 }}
        >
          View All Forms
        </Button>
      </Container>
    );
  }
  
  const renderField = (field) => {
    switch (field.type) {
      case 'text':
        return (
          <TextField
            fullWidth
            id={field.name}
            name={field.name}
            label={field.label}
            value={formData[field.name] || ''}
            onChange={handleInputChange}
            error={!!errors[field.name]}
            helperText={errors[field.name] || ''}
            required={field.required}
            margin="normal"
          />
        );
      case 'textarea':
        return (
          <TextField
            fullWidth
            id={field.name}
            name={field.name}
            label={field.label}
            value={formData[field.name] || ''}
            onChange={handleInputChange}
            error={!!errors[field.name]}
            helperText={errors[field.name] || ''}
            required={field.required}
            margin="normal"
            multiline
            rows={4}
          />
        );
      case 'select':
        return (
          <FormControl 
            fullWidth 
            margin="normal"
            error={!!errors[field.name]}
          >
            <InputLabel id={`${field.name}-label`}>{field.label}</InputLabel>
            <Select
              labelId={`${field.name}-label`}
              id={field.name}
              name={field.name}
              value={formData[field.name] || ''}
              onChange={handleInputChange}
              label={field.label}
              required={field.required}
            >
              {field.options && field.options.map((option, idx) => (
                <MenuItem key={idx} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
            {errors[field.name] && (
              <FormHelperText>{errors[field.name]}</FormHelperText>
            )}
          </FormControl>
        );
      case 'array':
        return (
          <Box sx={{ mt: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              {field.label}
              {errors[field.name] && (
                <Typography color="error" variant="caption" sx={{ ml: 1 }}>
                  ({errors[field.name]})
                </Typography>
              )}
            </Typography>
            
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Add all team members who will be working on this project. Use the email field to search for registered students.
            </Typography>
            
            {(formData[field.name] || []).map((item, index) => (
              <Card key={index} sx={{ mb: 2, mt: 2, borderLeft: '4px solid #1976d2' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                    <Typography variant="subtitle1">
                      {`Team Member #${index + 1}`}
                    </Typography>
                    {index > 0 && (
                      <IconButton 
                        color="error" 
                        onClick={() => removeArrayItem(field.name, index)}
                        size="small"
                      >
                        <DeleteIcon />
                      </IconButton>
                    )}
                  </Box>
                  
                  <Grid container spacing={2}>
                    {field.arrayFields && field.arrayFields.map((arrayField, fieldIndex) => (
                      <Grid item xs={12} md={arrayField.name === 'email' ? 12 : 6} key={fieldIndex}>
                        {arrayField.name === 'email' ? (
                          <Autocomplete
                            id={`${field.name}-${index}-${arrayField.name}`}
                            options={studentSuggestions}
                            getOptionLabel={(option) => option.email || ''}
                            value={studentSuggestions.find(s => s.email === item.email) || null}
                            isOptionEqualToValue={(option, value) => option.email === value.email}
                            freeSolo
                            renderOption={(props, option) => (
                              <li {...props}>
                                <Box>
                                  <Typography variant="body1">{option.name}</Typography>
                                  <Typography variant="caption" color="textSecondary">
                                    {option.email} 
                                    {option.department && ` - ${option.department}`}
                                  </Typography>
                                </Box>
                              </li>
                            )}
                            onChange={(e, newValue) => 
                              handleAutocompleteChange(field.name, index, arrayField.name, newValue)
                            }
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                label={arrayField.label}
                                error={!!errors[`${field.name}[${index}].${arrayField.name}`]}
                                helperText={errors[`${field.name}[${index}].${arrayField.name}`] || ''}
                                fullWidth
                                required={arrayField.required}
                                margin="normal"
                                onChange={(e) => {
                                  handleArrayFieldChange(field.name, index, arrayField.name, e.target.value);
                                }}
                                value={item[arrayField.name] || ''}
                              />
                            )}
                          />
                        ) : (
                          <TextField
                            id={`${field.name}-${index}-${arrayField.name}`}
                            label={arrayField.label}
                            error={!!errors[`${field.name}[${index}].${arrayField.name}`]}
                            helperText={errors[`${field.name}[${index}].${arrayField.name}`] || ''}
                            fullWidth
                            required={arrayField.required}
                            margin="normal"
                            onChange={(e) => 
                              handleArrayFieldChange(field.name, index, arrayField.name, e.target.value)
                            }
                            value={item[arrayField.name] || ''}
                          />
                        )}
                      </Grid>
                    ))}
                  </Grid>
                  
                  {/* Display student info if found */}
                  {item.studentId && item.name && (
                    <Box sx={{ mt: 1, p: 1, bgcolor: 'action.hover', borderRadius: 1 }}>
                      <Typography variant="subtitle2" color="primary">
                        <PersonIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 1 }} />
                        Existing student found: {item.name}
                      </Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            ))}
            
            <Button
              startIcon={<AddIcon />}
              variant="contained"
              color="secondary"
              onClick={() => addArrayItem(field.name)}
              fullWidth
              sx={{ mt: 2, mb: 1, py: 1 }}
            >
              Add Another Team Member
            </Button>
            
            <Typography variant="caption" color="text.secondary" textAlign="center" display="block">
              You can add as many team members as needed for your project.
            </Typography>
          </Box>
        );
      default:
        return (
          <TextField
            fullWidth
            id={field.name}
            name={field.name}
            label={field.label}
            value={formData[field.name] || ''}
            onChange={handleInputChange}
            error={!!errors[field.name]}
            helperText={errors[field.name] || ''}
            required={field.required}
            margin="normal"
          />
        );
    }
  };
  
  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 6 }}>
      <Paper elevation={3} sx={{ p: { xs: 2, md: 4 } }}>
        <Typography variant="h4" component="h1" gutterBottom>
          {form.title}
        </Typography>
        
        {form.description && (
          <Typography variant="body1" color="textSecondary" paragraph>
            {form.description}
          </Typography>
        )}
        
        <Divider sx={{ my: 3 }} />
        
        <form onSubmit={handleSubmit}>
          {form.fields.map((field, index) => (
            <Box key={index}>
              {renderField(field)}
            </Box>
          ))}
          
          <Box sx={{ mt: 4, display: 'flex', justifyContent: 'space-between' }}>
            <Button 
              variant="outlined" 
              onClick={() => navigate(-1)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              variant="contained" 
              color="primary"
              disabled={submitting}
              startIcon={submitting ? <CircularProgress size={20} /> : null}
            >
              {submitting ? 'Submitting...' : 'Submit'}
            </Button>
          </Box>
        </form>
      </Paper>
      
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={6000} 
        onClose={handleCloseSnackbar}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default StudentForm; 