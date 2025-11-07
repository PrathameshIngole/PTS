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
  TextField,
  InputAdornment,
  Grid,
  Card,
  CardContent,
  Skeleton
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import SchoolIcon from '@mui/icons-material/School';
import api from '../../services/api';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

// Helper function to convert class number to year label
const getYearLabel = (classNum) => {
  switch (classNum) {
    case 1:
      return 'First Year';
    case 2:
      return 'Second Year';
    case 3:
      return 'Third Year';
    case 4:
      return 'Final Year';
    default:
      return `Year ${classNum}`;
  }
};

const Students = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [yearFilter, setYearFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    byYear: {},
    byDepartment: {}
  });

  useEffect(() => {
    fetchStudents();
    fetchDepartments();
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

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users/students');
      setStudents(response.data.data);
      
      // Calculate statistics
      const totalStudents = response.data.data.length;
      const yearCounts = {};
      const departmentCounts = {};
      
      response.data.data.forEach(student => {
        // Count by year
        if (student.class) {
          const yearLabel = getYearLabel(student.class);
          yearCounts[yearLabel] = (yearCounts[yearLabel] || 0) + 1;
        }
        
        // Count by department
        if (student.department) {
          departmentCounts[student.department] = (departmentCounts[student.department] || 0) + 1;
        }
      });
      
      setStats({
        total: totalStudents,
        byYear: yearCounts,
        byDepartment: departmentCounts
      });
      
      setError('');
    } catch (err) {
      console.error('Error fetching students:', err);
      setError('Failed to load students. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleYearFilterChange = (event) => {
    setYearFilter(event.target.value);
    setPage(0);
  };

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
    setPage(0);
  };

  // Filter students based on selected year and search term
  const filteredStudents = students.filter(student => {
    const yearLabel = getYearLabel(student.class);
    const matchesYear = !yearFilter || yearLabel === yearFilter;
    
    const matchesSearch = !searchTerm || 
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.department.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesYear && matchesSearch;
  });

  // Pagination
  const paginatedStudents = filteredStudents.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  if (loading && students.length === 0) {
    return <LoadingSpinner message="Loading students..." />;
  }

  return (
    <Container maxWidth="lg">
      <Box mb={4} mt={2}>
        <Typography variant="h4" component="h1" gutterBottom>
          <SchoolIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
          Students Management
        </Typography>
        <Typography variant="body1" color="textSecondary">
          View and manage student information
        </Typography>
        <Divider sx={{ mt: 2, mb: 4 }} />

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Total Students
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
                  Students by Year
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {loading ? (
                    Array(4).fill(0).map((_, index) => (
                      <Skeleton key={index} width={100} height={32} />
                    ))
                  ) : (
                    Object.entries(stats.byYear).map(([year, count]) => (
                      <Chip 
                        key={year} 
                        label={`${year}: ${count}`} 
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

        {/* Filters */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel id="year-filter-label">Filter by Year</InputLabel>
              <Select
                labelId="year-filter-label"
                id="year-filter"
                value={yearFilter}
                onChange={handleYearFilterChange}
                label="Filter by Year"
              >
                <MenuItem value="">
                  <em>All Years</em>
                </MenuItem>
                <MenuItem value="First Year">First Year</MenuItem>
                <MenuItem value="Second Year">Second Year</MenuItem>
                <MenuItem value="Third Year">Third Year</MenuItem>
                <MenuItem value="Final Year">Final Year</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Search Students"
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

        {/* Students Table */}
        <Paper sx={{ width: '100%', mb: 2 }}>
          <TableContainer>
            <Table stickyHeader aria-label="students table">
              <TableHead>
                <TableRow>
                  <TableCell width="30%"><strong>Name</strong></TableCell>
                  <TableCell width="25%"><strong>Email</strong></TableCell>
                  <TableCell width="20%"><strong>Department</strong></TableCell>
                  <TableCell width="15%"><strong>Year</strong></TableCell>
                  <TableCell width="10%"><strong>Group Status</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedStudents.length > 0 ? (
                  paginatedStudents.map((student) => (
                    <TableRow key={student._id}>
                      <TableCell>{student.name}</TableCell>
                      <TableCell>{student.email}</TableCell>
                      <TableCell>{student.department}</TableCell>
                      <TableCell>{getYearLabel(student.class)}</TableCell>
                      <TableCell>
                        {student.group ? (
                          <Chip 
                            label="In Group" 
                            size="small" 
                            color="success" 
                            variant="outlined" 
                          />
                        ) : (
                          <Chip 
                            label="No Group" 
                            size="small" 
                            color="default" 
                            variant="outlined" 
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      <Typography variant="body1" color="textSecondary" sx={{ py: 2 }}>
                        No students found matching the current filters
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
            count={filteredStudents.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>
      </Box>
    </Container>
  );
};

export default Students; 