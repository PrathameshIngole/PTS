import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Container,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  IconButton,
  Chip,
  Alert,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import api from '../../services/api';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const CoordinatorsList = () => {
  const [coordinators, setCoordinators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [coordinatorToDelete, setCoordinatorToDelete] = useState(null);
  
  const navigate = useNavigate();

  useEffect(() => {
    fetchCoordinators();
  }, [page, rowsPerPage]);

  const fetchCoordinators = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/users?role=coordinator&page=${page + 1}&limit=${rowsPerPage}`);
      setCoordinators(response.data.data);
      setTotalCount(response.data.meta.total);
      setError('');
    } catch (err) {
      setError('Failed to load coordinators. Please try again later.');
      console.error(err);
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

  const handleCreateCoordinator = () => {
    navigate('/admin/coordinators/create');
  };
  
  const handleEdit = (id) => {
    navigate(`/admin/coordinators/edit/${id}`);
  };
  
  const handleDeleteClick = (coordinator) => {
    setCoordinatorToDelete(coordinator);
    setDeleteDialogOpen(true);
  };
  
  const handleDeleteConfirm = async () => {
    if (!coordinatorToDelete) return;
    
    try {
      await api.delete(`/users/${coordinatorToDelete._id}`);
      setDeleteDialogOpen(false);
      setCoordinatorToDelete(null);
      
      // Refresh the list
      fetchCoordinators();
    } catch (err) {
      setError('Failed to delete coordinator. Please try again later.');
      console.error(err);
    }
  };
  
  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setCoordinatorToDelete(null);
  };

  if (loading && coordinators.length === 0) {
    return <LoadingSpinner message="Loading coordinators..." />;
  }

  return (
    <Container maxWidth="lg">
      <Paper elevation={3} sx={{ p: 4, my: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <AdminPanelSettingsIcon color="primary" fontSize="large" sx={{ mr: 2 }} />
            <Typography variant="h4" component="h1">
              Coordinators
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreateCoordinator}
          >
            Create Coordinator
          </Button>
        </Box>
        
        <Typography variant="body1" color="text.secondary" gutterBottom>
          Manage coordinator accounts. Coordinators have elevated privileges to manage projects, users, and system settings.
        </Typography>
        
        <Divider sx={{ my: 3 }} />
        
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}
        
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Joined</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {coordinators.length > 0 ? (
                coordinators.map((coordinator) => (
                  <TableRow key={coordinator._id}>
                    <TableCell>{coordinator.name}</TableCell>
                    <TableCell>{coordinator.email}</TableCell>
                    <TableCell>{coordinator.department}</TableCell>
                    <TableCell>
                      {new Date(coordinator.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={coordinator.isActive ? 'Active' : 'Inactive'} 
                        color={coordinator.isActive ? 'success' : 'error'} 
                        size="small" 
                      />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton 
                        size="small" 
                        color="primary" 
                        onClick={() => handleEdit(coordinator._id)}
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton 
                        size="small" 
                        color="error" 
                        onClick={() => handleDeleteClick(coordinator)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    <Typography variant="body1" sx={{ py: 2 }}>
                      No coordinators found
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        
        <TablePagination
          component="div"
          count={totalCount}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[5, 10, 25]}
        />
        
        {/* Delete Confirmation Dialog */}
        <Dialog
          open={deleteDialogOpen}
          onClose={handleDeleteCancel}
        >
          <DialogTitle>
            Confirm Deletion
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              Are you sure you want to delete the coordinator "{coordinatorToDelete?.name}"? This action cannot be undone.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleDeleteCancel} color="primary">
              Cancel
            </Button>
            <Button onClick={handleDeleteConfirm} color="error" variant="contained">
              Delete
            </Button>
          </DialogActions>
        </Dialog>
      </Paper>
    </Container>
  );
};

export default CoordinatorsList; 