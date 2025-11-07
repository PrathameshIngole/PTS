import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Container,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  OutlinedInput,
  ListItemText,
  Checkbox,
  Card,
  CardContent,
  TextField,
  InputAdornment,
  Grid,
  Skeleton,
  Button,
  Snackbar
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PeopleIcon from '@mui/icons-material/People';
import RefreshIcon from '@mui/icons-material/Refresh';
import api from '../../services/api';
import userService from '../../services/userService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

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

const Guides = () => {
  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [departments, setDepartments] = useState([]);
  const [selectedDepartments, setSelectedDepartments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'info'
  });
  const [stats, setStats] = useState({
    total: 0,
    byDepartment: {}
  });

  useEffect(() => {
    fetchDepartments();
    fetchGuides();
  }, []);

  const fetchDepartments = async () => {
    try {
      const response = await api.get('/users/departments');
      setDepartments(response.data.data);
    } catch (err) {
      console.error('Error fetching departments:', err);
      setError('Failed to load departments. Please try again later.');
    }
  };

  const fetchGuides = async () => {
    try {
      setLoading(true);
      // Use the specialized endpoint for guide specializations
      const response = await userService.getGuideSpecializations();
      console.log('Received guides data:', response.data);
      
      if (!response.data || !response.data.data) {
        setError('Invalid response format from server');
        return;
      }

      // Store guides data
      setGuides(response.data.data);
      
      // Calculate statistics
      const totalGuides = response.data.data.length;
      const departmentCounts = {};
      
      response.data.data.forEach(guide => {
        if (guide.department) {
          departmentCounts[guide.department] = (departmentCounts[guide.department] || 0) + 1;
        }
      });
      
      setStats({
        total: totalGuides,
        byDepartment: departmentCounts
      });
      
      // Check if any guides have empty specializations
      const guidesWithoutSpecializations = response.data.data.filter(guide => 
        !guide.specialization || guide.specialization.length === 0
      );
      
      console.log(`Found ${guidesWithoutSpecializations.length} guides without specializations`);
      
      if (guidesWithoutSpecializations.length > 0) {
        console.log('Initializing guide specializations for guides without them');
        initializeGuideSpecializations(guidesWithoutSpecializations);
      }
      
      setError('');
    } catch (err) {
      console.error('Error fetching guides:', err);
      setError('Failed to load guides. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  // Initialize guide specializations if they are empty
  const initializeGuideSpecializations = async (guidesWithoutSpecializations) => {
    try {
      // Simply call handleManualInitialization to update all guides at once
      await handleManualInitialization();
    } catch (err) {
      console.error('Error initializing guide specializations:', err);
    }
  };

  // Handle manual initialization of guide specializations
  const handleManualInitialization = async () => {
    try {
      setLoading(true);
      
      // Use the direct method to fix guide specializations
      await userService.fixGuideSpecializations();
      
      // Show success message
      setSnackbar({
        open: true,
        message: 'Successfully restored original guide specializations',
        severity: 'success'
      });
      
      // Refresh guides data after updating
      const updatedResponse = await userService.getGuideSpecializations();
      setGuides(updatedResponse.data.data);
      
    } catch (err) {
      console.error('Error updating guide specializations:', err);
      setSnackbar({
        open: true,
        message: 'Failed to update guide specializations',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };
  
  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleDepartmentChange = (event) => {
    const {
      target: { value },
    } = event;
    setSelectedDepartments(
      // On autofill we get a stringified value.
      typeof value === 'string' ? value.split(',') : value,
    );
    setPage(0);
  };

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
    setPage(0);
  };

  // Filter guides based on selected departments and search term
  const filteredGuides = guides.filter(guide => {
    const matchesDepartment = selectedDepartments.length === 0 || 
      selectedDepartments.includes(guide.department);
    
    const matchesSearch = !searchTerm || 
      guide.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      guide.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (guide.specialization && guide.specialization.some(spec => 
        spec.toLowerCase().includes(searchTerm.toLowerCase())
      ));
    
    return matchesDepartment && matchesSearch;
  });

  // Pagination
  const paginatedGuides = filteredGuides.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  if (loading && guides.length === 0) {
    return <LoadingSpinner message="Loading guides..." />;
  }

  return (
    <Container maxWidth="lg">
      <Box mb={4} mt={2}>
        <Typography variant="h4" component="h1" gutterBottom>
          <PeopleIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
          Guides Management
        </Typography>
        <Typography variant="body1" color="textSecondary">
          View and manage guide information and specializations
        </Typography>
        <Divider sx={{ mt: 2, mb: 4 }} />

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Total Guides
                </Typography>
                <Typography variant="h3">
                  {loading ? <Skeleton width={100} /> : stats.total}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Guides by Department
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {loading ? (
                    Array(3).fill(0).map((_, index) => (
                      <Skeleton key={index} width={100} height={32} />
                    ))
                  ) : (
                    Object.entries(stats.byDepartment).map(([dept, count]) => (
                      <Chip 
                        key={dept} 
                        label={`${dept}: ${count}`} 
                        color="primary" 
                        variant="outlined" 
                        sx={{ m: 0.5 }} 
                      />
                    ))
                  )}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {/* Action Buttons */}
        <Box sx={{ mb: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="contained"
            color="primary"
            size="large"
            startIcon={<RefreshIcon />}
            onClick={handleManualInitialization}
            disabled={loading}
            sx={{ fontWeight: 'bold' }}
          >
            Set Original Guide Specializations
          </Button>
        </Box>

        {/* Filters */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel id="department-filter-label">Filter by Department</InputLabel>
              <Select
                labelId="department-filter-label"
                id="department-filter"
                multiple
                value={selectedDepartments}
                onChange={handleDepartmentChange}
                input={<OutlinedInput label="Filter by Department" />}
                renderValue={(selected) => selected.join(', ')}
                MenuProps={MenuProps}
              >
                {departments.map((department) => (
                  <MenuItem key={department} value={department}>
                    <Checkbox checked={selectedDepartments.indexOf(department) > -1} />
                    <ListItemText primary={department} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Search Guides"
              variant="outlined"
              value={searchTerm}
              onChange={handleSearchChange}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
        </Grid>

        {/* Guides Table */}
        <Paper sx={{ width: '100%', mb: 2 }}>
          <TableContainer>
            <Table stickyHeader aria-label="guides table">
              <TableHead>
                <TableRow>
                  <TableCell width="30%"><strong>Name</strong></TableCell>
                  <TableCell width="20%"><strong>Email</strong></TableCell>
                  <TableCell width="15%"><strong>Department</strong></TableCell>
                  <TableCell width="35%"><strong>Specialization</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedGuides.length > 0 ? (
                  paginatedGuides.map((guide) => (
                    <TableRow key={guide._id}>
                      <TableCell>{guide.name}</TableCell>
                      <TableCell>{guide.email}</TableCell>
                      <TableCell>{guide.department}</TableCell>
                      <TableCell>
                        {guide.specialization && guide.specialization.length > 0 ? (
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                            {guide.specialization.map((spec, index) => (
                              <Chip 
                                key={index} 
                                label={spec} 
                                size="small" 
                                color="primary" 
                                variant="outlined"
                                sx={{ margin: '2px' }}
                              />
                            ))}
                          </Box>
                        ) : (
                          <Typography variant="body2" color="textSecondary">
                            No specializations
                          </Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} align="center">
                      <Typography variant="body1" color="textSecondary" sx={{ py: 2 }}>
                        No guides found matching the current filters
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={filteredGuides.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>
        
        {/* Snackbar for notifications */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={handleCloseSnackbar}
          message={snackbar.message}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        />
      </Box>
    </Container>
  );
};

export default Guides; 