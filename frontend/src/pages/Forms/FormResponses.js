import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Container,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  CircularProgress,
  Alert,
  Chip,
  IconButton,
  Tooltip,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PersonIcon from '@mui/icons-material/Person';
import GroupIcon from '@mui/icons-material/Group';
import DeleteIcon from '@mui/icons-material/Delete';
import api from '../../services/api';

const FormResponses = () => {
  const { formId } = useParams();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  
  const [form, setForm] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  // Add state for delete confirmation dialog
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });
  
  // Add state for response deletion
  const [responseToDelete, setResponseToDelete] = useState(null);
  const [showResponseDeleteDialog, setShowResponseDeleteDialog] = useState(false);
  const [responseDeleteLoading, setResponseDeleteLoading] = useState(false);
  
  useEffect(() => {
    fetchFormAndResponses();
  }, [formId]);
  
  const fetchFormAndResponses = async () => {
    try {
      setLoading(true);
      
      // Fetch form details
      const formResponse = await api.get(`/forms/${formId}`);
      setForm(formResponse.data.data);
      
      // Fetch form responses
      const responsesResponse = await api.get(`/forms/${formId}/responses`);
      setResponses(responsesResponse.data.data);
      
      setLoading(false);
    } catch (err) {
      console.error('Error fetching form data:', err);
      setError(err.response?.data?.error || 'Failed to fetch form data');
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
  
  const handleAllocateGuides = () => {
    navigate(`/forms?allocate=${formId}`);
  };
  
  const handleDeleteForm = async () => {
    try {
      setDeleteLoading(true);
      
      // Delete the form
      await api.delete(`/forms/${formId}`);
      
      setDeleteLoading(false);
      setShowDeleteDialog(false);
      
      // Set success message in session storage to show on forms page
      sessionStorage.setItem('form_deleted', 'true');
      
      // Navigate back to forms page
      navigate('/forms');
    } catch (err) {
      console.error('Error deleting form:', err);
      setDeleteLoading(false);
      setShowDeleteDialog(false);
      setSnackbar({
        open: true,
        message: err.response?.data?.error || 'Failed to delete form',
        severity: 'error'
      });
    }
  };
  
  // Function to handle deleting a response
  const handleDeleteResponse = async () => {
    if (!responseToDelete) return;
    
    try {
      setResponseDeleteLoading(true);
      
      // Call the API to delete the response
      await api.delete(`/forms/${formId}/responses/${responseToDelete._id}`);
      
      // Remove the deleted response from the state
      setResponses(prevResponses => 
        prevResponses.filter(response => response._id !== responseToDelete._id)
      );
      
      setResponseDeleteLoading(false);
      setShowResponseDeleteDialog(false);
      setResponseToDelete(null);
      
      setSnackbar({
        open: true,
        message: 'Response deleted successfully',
        severity: 'success'
      });
    } catch (err) {
      console.error('Error deleting response:', err);
      setResponseDeleteLoading(false);
      setShowResponseDeleteDialog(false);
      
      setSnackbar({
        open: true,
        message: err.response?.data?.error || 'Failed to delete response',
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
  
  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'warning';
      case 'approved':
        return 'success';
      case 'rejected':
        return 'error';
      default:
        return 'default';
    }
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
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/forms')}
        >
          Back to Forms
        </Button>
      </Container>
    );
  }
  
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Box>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate('/forms')}
            sx={{ mb: 2 }}
          >
            Back to Forms
          </Button>
          <Typography variant="h4" component="h1" gutterBottom>
            {form?.title} - Responses
          </Typography>
          <Typography color="text.secondary" gutterBottom>
            {form?.description}
          </Typography>
          <Box sx={{ mt: 1 }}>
            <Chip 
              label={`Status: ${form?.status}`} 
              color={form?.status === 'active' ? 'success' : 'default'}
              sx={{ mr: 1 }}
            />
            <Chip 
              label={`Responses: ${responses.length}`} 
              color="primary"
            />
          </Box>
        </Box>
        <Box>
          <Button
            variant="contained"
            color="error"
            startIcon={<DeleteIcon />}
            onClick={() => setShowDeleteDialog(true)}
            sx={{ mr: 2 }}
          >
            Delete Form
          </Button>
          <Button
            variant="contained"
            startIcon={<PersonAddIcon />}
            onClick={handleAllocateGuides}
            disabled={responses.length === 0}
          >
            Allocate Guides
          </Button>
        </Box>
      </Box>
      
      <Divider sx={{ mb: 3 }} />
      
      {responses.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="h6" gutterBottom>
            No responses yet
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Once students submit responses to this form, they will appear here.
          </Typography>
        </Paper>
      ) : (
        <Paper sx={{ width: '100%', mb: 2 }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Student</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Preferred Domain</TableCell>
                  <TableCell>Project Name</TableCell>
                  <TableCell>Team Members</TableCell>
                  <TableCell>Submission Date</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {responses
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((response) => (
                    <TableRow key={response._id}>
                      <TableCell>
                        {response.studentName}
                        {response.student && (
                          <Typography variant="caption" display="block">
                            {response.student.email}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {response.isGroupLeader ? (
                          <Chip label="Group Leader" color="primary" size="small" />
                        ) : (
                          <Chip label="Member" size="small" />
                        )}
                      </TableCell>
                      <TableCell>{response.preferredDomain}</TableCell>
                      <TableCell>{response.projectName}</TableCell>
                      <TableCell>
                        {response.parsedTeamMembers && response.parsedTeamMembers.length > 0 ? (
                          <Box>
                            <Typography variant="caption" sx={{ fontWeight: 'bold' }}>
                              {response.parsedTeamMembers.length} team members
                            </Typography>
                            <Box sx={{ maxHeight: 100, overflow: 'auto' }}>
                              {response.parsedTeamMembers.map((member, idx) => (
                                <Typography key={idx} variant="caption" display="block" sx={{ fontSize: '0.7rem' }}>
                                  • {member.name} ({member.email})
                                </Typography>
                              ))}
                            </Box>
                          </Box>
                        ) : response.isGroupLeader ? (
                          <Typography variant="caption">No team members added</Typography>
                        ) : (
                          <Typography variant="caption">-</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {new Date(response.submittedAt).toLocaleDateString()} 
                        <Typography variant="caption" display="block">
                          {new Date(response.submittedAt).toLocaleTimeString()}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={response.status} 
                          color={getStatusColor(response.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Tooltip title="View Details">
                          <IconButton
                            size="small"
                            onClick={() => navigate(`/forms/${formId}/responses/${response._id}`)}
                          >
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Response">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => {
                              setResponseToDelete(response);
                              setShowResponseDeleteDialog(true);
                            }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={responses.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>
      )}
      
      {/* Delete Form Confirmation Dialog */}
      <Dialog 
        open={showDeleteDialog} 
        onClose={() => setShowDeleteDialog(false)}
      >
        <DialogTitle>Delete Form</DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Are you sure you want to delete this form? This action cannot be undone.
          </Typography>
          <Typography variant="body2" color="error" sx={{ mt: 2 }}>
            Any responses collected with this form will also be deleted.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDeleteDialog(false)} disabled={deleteLoading}>
            Cancel
          </Button>
          <Button 
            onClick={handleDeleteForm} 
            color="error" 
            variant="contained"
            disabled={deleteLoading}
            startIcon={deleteLoading ? <CircularProgress size={20} /> : <DeleteIcon />}
          >
            {deleteLoading ? 'Deleting...' : 'Delete Form'}
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Delete Response Confirmation Dialog */}
      <Dialog 
        open={showResponseDeleteDialog} 
        onClose={() => {
          if (!responseDeleteLoading) {
            setShowResponseDeleteDialog(false);
            setResponseToDelete(null);
          }
        }}
      >
        <DialogTitle>Delete Response</DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Are you sure you want to delete this response from {responseToDelete?.studentName}?
          </Typography>
          {responseToDelete?.isGroupLeader && responseToDelete?.parsedTeamMembers?.length > 0 && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              This is a group leader response with {responseToDelete.parsedTeamMembers.length} team members.
              Deleting it may affect group and project assignments.
            </Alert>
          )}
          <Typography variant="body2" color="error" sx={{ mt: 2 }}>
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => {
              setShowResponseDeleteDialog(false);
              setResponseToDelete(null);
            }} 
            disabled={responseDeleteLoading}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleDeleteResponse} 
            color="error" 
            variant="contained"
            disabled={responseDeleteLoading}
            startIcon={responseDeleteLoading ? <CircularProgress size={20} /> : <DeleteIcon />}
          >
            {responseDeleteLoading ? 'Deleting...' : 'Delete Response'}
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default FormResponses;