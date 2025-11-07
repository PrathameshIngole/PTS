import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  Container,
  Divider,
  Alert,
  MenuItem,
  InputAdornment,
  IconButton,
  Grid,
  Stepper,
  Step,
  StepLabel,
  Select,
  OutlinedInput,
  Chip,
  FormControl,
  InputLabel,
  FormHelperText,
  ListItemText,
  Checkbox
} from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { setCredentials, selectCurrentUser } from '../../redux/slices/authSlice';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import PersonAddAltIcon from '@mui/icons-material/PersonAddAlt';
import authService from '../../services/authService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

// Menu Props for Select component
const ITEM_HEIGHT = 48;
const ITEM_PADDING_TOP = 8;
const MenuProps = {
  PaperProps: {
    style: {
      maxHeight: ITEM_HEIGHT * 6.5 + ITEM_PADDING_TOP,
      width: 250,
    },
  },
};

// Specialization options for guides
const specializations = [
  'Web Development',
  'Mobile Development',
  'Machine Learning',
  'Data Science',
  'Cloud Computing',
  'DevOps',
  'Cybersecurity',
  'IoT',
  'Blockchain',
  'Artificial Intelligence',
  'Backend Development',
  'Frontend Development',
  'Database Management',
  'Information Systems',
  'Software Architecture',
  'Network Security',
  'UI/UX Design',
  'Game Development',
  'Embedded Systems',
  'Natural Language Processing',
  'Computer Vision'
];

const Register = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState('');
  
  // Get current user for role-based rendering
  const user = useSelector(selectCurrentUser);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student', // Default role
    department: '',
    class: '', // Only for students
    specialization: [], // Only for guides - an array for multiple selections
  });
  
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleTogglePassword = () => {
    setShowPassword(!showPassword);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'class' ? Number(value) : value
    });
  };

  // Handle specialization selection specifically for multi-select
  const handleSpecializationChange = (event) => {
    const { value } = event.target;
    setFormData({
      ...formData,
      specialization: typeof value === 'string' ? value.split(',') : value,
    });
  };

  const handleNext = () => {
    if (activeStep === 0) {
      // Validate basic information
      if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword) {
        setError('Please fill in all required fields');
        return;
      }
      
      if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match');
        return;
      }
      
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters long');
        return;
      }
      
      // Simple email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        setError('Please enter a valid email address');
        return;
      }
    }
    
    setError('');
    setActiveStep((prevStep) => prevStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Final validation
    if (formData.role === 'student' && !formData.class) {
      setError('Please select your class');
      return;
    }
    
    if (formData.role === 'guide' && !formData.specialization.length) {
      setError('Please select at least one specialization');
      return;
    }
    
    if (!formData.department) {
      setError('Please select your department');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await authService.register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        department: formData.department,
        class: formData.role === 'student' ? Number(formData.class) : undefined,
        specialization: formData.specialization
      });
      
      if (response.data) {
        // Show success message and redirect to login
        setSuccess('Registration successful! You can now log in.');
        
        // Redirect to login page after a short delay
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 
        'Registration failed. Please try again later.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Creating your account..." />;
  }

  const steps = ['Basic Information', 'Role & Department'];

  const renderBasicInfoForm = () => (
    <Box>
      <TextField
        margin="normal"
        required
        fullWidth
        id="name"
        label="Full Name"
        name="name"
        autoFocus
        value={formData.name}
        onChange={handleChange}
      />
      <TextField
        margin="normal"
        required
        fullWidth
        id="email"
        label="Email Address"
        name="email"
        autoComplete="email"
        value={formData.email}
        onChange={handleChange}
      />
      <TextField
        margin="normal"
        required
        fullWidth
        name="password"
        label="Password"
        type={showPassword ? 'text' : 'password'}
        id="password"
        value={formData.password}
        onChange={handleChange}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label="toggle password visibility"
                onClick={handleTogglePassword}
                edge="end"
              >
                {showPassword ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />
      <TextField
        margin="normal"
        required
        fullWidth
        name="confirmPassword"
        label="Confirm Password"
        type={showPassword ? 'text' : 'password'}
        id="confirmPassword"
        value={formData.confirmPassword}
        onChange={handleChange}
      />
    </Box>
  );

  const renderRoleAndDepartmentForm = () => (
    <Box>
      <TextField
        select
        margin="normal"
        required
        fullWidth
        id="role"
        label="Role"
        name="role"
        value={formData.role}
        onChange={handleChange}
      >
        <MenuItem value="student">Student</MenuItem>
        <MenuItem value="guide">Guide</MenuItem>
        {user?.role === 'admin' && <MenuItem value="coordinator">Coordinator</MenuItem>}
      </TextField>
      
      <TextField
        select
        margin="normal"
        required
        fullWidth
        id="department"
        label="Department"
        name="department"
        value={formData.department}
        onChange={handleChange}
      >
        <MenuItem value="Computer Science">Computer Science</MenuItem>
        <MenuItem value="Information Technology">Information Technology</MenuItem>
        <MenuItem value="Electronics">Electronics</MenuItem>
        <MenuItem value="Mechanical">Mechanical</MenuItem>
        <MenuItem value="Civil">Civil</MenuItem>
      </TextField>
      
      {formData.role === 'student' && (
        <TextField
          select
          margin="normal"
          required
          fullWidth
          id="class"
          label="Class Year"
          name="class"
          value={formData.class}
          onChange={handleChange}
        >
          <MenuItem value={1}>First Year</MenuItem>
          <MenuItem value={2}>Second Year</MenuItem>
          <MenuItem value={3}>Third Year</MenuItem>
          <MenuItem value={4}>Fourth Year</MenuItem>
        </TextField>
      )}
      
      {formData.role === 'guide' && (
        <FormControl fullWidth margin="normal" required>
          <InputLabel id="specialization-label">Specialization</InputLabel>
          <Select
            labelId="specialization-label"
            id="specialization"
            multiple
            value={formData.specialization}
            onChange={handleSpecializationChange}
            input={<OutlinedInput label="Specialization" />}
            renderValue={(selected) => (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                {selected.map((value) => (
                  <Chip key={value} label={value} size="small" />
                ))}
              </Box>
            )}
            MenuProps={MenuProps}
          >
            {specializations.map((specialization) => (
              <MenuItem key={specialization} value={specialization}>
                <Checkbox checked={formData.specialization.indexOf(specialization) > -1} />
                <ListItemText primary={specialization} />
              </MenuItem>
            ))}
          </Select>
          <FormHelperText>Select one or more specializations</FormHelperText>
        </FormControl>
      )}
    </Box>
  );

  return (
    <Container component="main" maxWidth="xs">
      <Paper 
        elevation={3} 
        sx={{ 
          marginTop: 8, 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          p: 4 
        }}
      >
        <Box 
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%'
          }}
        >
          <Box 
            sx={{ 
              bgcolor: 'primary.main', 
              color: 'white', 
              borderRadius: '50%', 
              p: 1,
              mb: 1
            }}
          >
            <PersonAddAltIcon />
          </Box>
          <Typography component="h1" variant="h5">
            Create Account
          </Typography>
          
          <Stepper activeStep={activeStep} sx={{ width: '100%', mt: 3 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
          
          {error && (
            <Alert severity="error" sx={{ mt: 2, width: '100%' }}>
              {error}
            </Alert>
          )}
          
          {success && (
            <Alert severity="success" sx={{ mt: 2, width: '100%' }}>
              {success}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3, width: '100%' }}>
            {activeStep === 0 ? renderBasicInfoForm() : renderRoleAndDepartmentForm()}
            
            <Grid container spacing={2} sx={{ mt: 2 }}>
              <Grid item xs={activeStep === 0 ? 12 : 6}>
                {activeStep === 0 ? (
                  <Button
                    fullWidth
                    variant="contained"
                    onClick={handleNext}
                  >
                    Next
                  </Button>
                ) : (
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={handleBack}
                  >
                    Back
                  </Button>
                )}
              </Grid>
              {activeStep === 1 && (
                <Grid item xs={6}>
                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                  >
                    Register
                  </Button>
                </Grid>
              )}
            </Grid>

            <Divider sx={{ my: 2 }} />

            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <Typography variant="body2">
                Already have an account?{' '}
                <Link to="/login" style={{ textDecoration: 'none' }}>
                  <Typography variant="body2" component="span" color="primary">
                    Sign In
                  </Typography>
                </Link>
              </Typography>
            </Box>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

export default Register; 