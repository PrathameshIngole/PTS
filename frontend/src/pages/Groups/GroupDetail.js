import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Grid, 
  Paper, 
  Button,
  Divider, 
  Chip, 
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemAvatar,
  Avatar,
  Tabs,
  Tab,
  IconButton,
  Card,
  CardContent,
  LinearProgress,
  Tooltip,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Snackbar
} from '@mui/material';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import api from '../../services/api';

// Icons
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonIcon from '@mui/icons-material/Person';
import EventIcon from '@mui/icons-material/Event';
import AssignmentIcon from '@mui/icons-material/Assignment';
import EventNoteIcon from '@mui/icons-material/EventNote';
import EditIcon from '@mui/icons-material/Edit';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import ChatIcon from '@mui/icons-material/Chat';
import GroupChat from '../../components/chat/GroupChat';

function TabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`group-tabpanel-${index}`}
      aria-labelledby={`group-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const statusColors = {
  forming: 'warning',
  active: 'success',
  completed: 'info',
  inactive: 'error'
};

const GroupDetail = () => {
  const { id } = useParams();
  const user = useSelector(selectCurrentUser);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [group, setGroup] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [tabValue, setTabValue] = useState(0);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [openMeetingDialog, setOpenMeetingDialog] = useState(false);
  const [openAddStudentDialog, setOpenAddStudentDialog] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [meetingFormData, setMeetingFormData] = useState({
    title: '',
    date: '',
    agenda: '',
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });
  const [showChat, setShowChat] = useState(false);

  useEffect(() => {
    const fetchGroupData = async () => {
      setLoading(true);
      try {
        // Fetch group details
        const groupResponse = await api.get(`/groups/${id}`);
        setGroup(groupResponse.data.data);
        
        // Fetch meetings for this group
        try {
          const meetingsResponse = await api.get(`/groups/${id}/meetings`);
          setMeetings(meetingsResponse.data.data);
        } catch (error) {
          console.error('Error fetching meetings:', error);
        }
        
        // Fetch submissions for this group
        try {
          const submissionsResponse = await api.get(`/submissions?group=${id}`);
          setSubmissions(submissionsResponse.data.data);
        } catch (error) {
          console.error('Error fetching submissions:', error);
        }
        
        // Fetch available students for adding to group (for guides/coordinators)
        if (user.role === 'guide' || user.role === 'coordinator') {
          try {
            const studentsResponse = await api.get('/users/unassigned-students');
            setAvailableStudents(studentsResponse.data.data);
          } catch (error) {
            console.error('Error fetching available students:', error);
          }
        }
      } catch (error) {
        console.error('Error fetching group data:', error);
        navigate('/groups');
      } finally {
        setLoading(false);
      }
    };

    fetchGroupData();
  }, [id, navigate, user.role]);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleOpenMeetingDialog = () => {
    setMeetingFormData({
      title: '',
      date: '',
      agenda: ''
    });
    setOpenMeetingDialog(true);
  };

  const handleCloseMeetingDialog = () => {
    setOpenMeetingDialog(false);
  };

  const handleMeetingInputChange = (e) => {
    const { name, value } = e.target;
    setMeetingFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleScheduleMeeting = async () => {
    try {
      const response = await api.post(`/groups/${id}/meetings`, meetingFormData);
      setMeetings([...meetings, response.data.data]);
      handleCloseMeetingDialog();
    } catch (error) {
      console.error('Error scheduling meeting:', error);
    }
  };

  const handleOpenAddStudentDialog = () => {
    setSelectedStudent('');
    setOpenAddStudentDialog(true);
  };

  const handleCloseAddStudentDialog = () => {
    setOpenAddStudentDialog(false);
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const handleAddStudent = async () => {
    try {
      await api.put(`/groups/${id}/students`, { studentId: selectedStudent });
      
      // Find the student to add to the local state
      const studentToAdd = availableStudents.find(student => student._id === selectedStudent);
      
      // Update the group state with the new student
      setGroup(prev => ({
        ...prev,
        students: [...prev.students, studentToAdd]
      }));
      
      // Remove the student from available students
      setAvailableStudents(prev => prev.filter(student => student._id !== selectedStudent));
      
      handleCloseAddStudentDialog();
      
      // Show success message
      setSnackbar({
        open: true,
        message: 'Student added to group successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error adding student:', error);
      
      // Handle detailed conflict errors
      if (error.response?.data?.details) {
        const details = error.response.data.details;
        const studentDetail = details[0]; // There should be only one in the addStudent case
        const conflictInfo = studentDetail.assignments.map(a => 
          `${a.group} (${a.project})`
        ).join(', ');
        
        setSnackbar({
          open: true,
          message: `${studentDetail.name} is already assigned to: ${conflictInfo}`,
          severity: 'error'
        });
      } else if (error.response?.data?.incompatibleStudents) {
        // Handle department/class compatibility errors
        const { referenceStudent, incompatibleStudents } = error.response.data;
        const studentDetail = incompatibleStudents[0]; // There should be only one in the addStudent case
        
        setSnackbar({
          open: true,
          message: `Student must be from the same department and class as others: ${referenceStudent.department} - ${referenceStudent.className || referenceStudent.class}`,
          severity: 'error'
        });
      } else {
        setSnackbar({
          open: true,
          message: error.response?.data?.message || 'Error adding student',
          severity: 'error'
        });
      }
    }
  };

  const handleRemoveStudent = async (studentId) => {
    if (window.confirm('Are you sure you want to remove this student from the group?')) {
      try {
        await api.delete(`/groups/${id}/students/${studentId}`);
        
        // Find the student to remove
        const studentToRemove = group.students.find(student => student._id === studentId);
        
        // Update the group state
        setGroup(prev => ({
          ...prev,
          students: prev.students.filter(student => student._id !== studentId)
        }));
        
        // Add the student back to available students
        setAvailableStudents(prev => [...prev, studentToRemove]);
      } catch (error) {
        console.error('Error removing student:', error);
      }
    }
  };

  // Add a new function to handle removing a guide
  const handleRemoveGuide = async () => {
    if (window.confirm('Are you sure you want to remove the guide from this group?')) {
      try {
        await api.delete(`/groups/${id}/guide`);
        
        // Update the group state
        setGroup(prev => ({
          ...prev,
          guide: null,
          status: 'forming'
        }));
        
        // Show success message
        setSnackbar({
          open: true,
          message: 'Guide removed from group successfully',
          severity: 'success'
        });
      } catch (error) {
        console.error('Error removing guide:', error);
        setSnackbar({
          open: true,
          message: error.response?.data?.message || 'Error removing guide',
          severity: 'error'
        });
      }
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!group) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="h5">Group not found</Typography>
        <Button 
          variant="outlined" 
          startIcon={<ArrowBackIcon />} 
          onClick={() => navigate('/groups')}
          sx={{ mt: 2 }}
        >
          Back to Groups
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Button 
            component={Link} 
            to="/groups" 
            sx={{ mr: 2 }}
            startIcon={<ArrowBackIcon />}
          >
            Back
          </Button>
          <Typography variant="h4" component="h1">
            {group?.name || 'Group Details'}
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<ChatIcon />}
            onClick={() => setShowChat(!showChat)}
          >
            {showChat ? 'Hide Chat' : 'Show Chat'}
          </Button>
          <Chip 
            label={group.status} 
            color={statusColors[group.status] || 'default'} 
            sx={{ ml: 2 }}
          />
        </Box>
      </Box>

      {group.description && (
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1, mb: 2 }}>
          {group.description}
        </Typography>
      )}

      <Divider sx={{ my: 2 }} />

      <Grid container spacing={3}>
        <Grid item xs={12} md={showChat ? 8 : 12}>
          <Paper sx={{ mb: 3 }}>
            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
              <Tabs value={tabValue} onChange={handleTabChange} aria-label="group tabs">
                <Tab label="Overview" id="group-tab-0" aria-controls="group-tabpanel-0" />
                <Tab label="Students" id="group-tab-1" aria-controls="group-tabpanel-1" />
                <Tab label="Meetings" id="group-tab-2" aria-controls="group-tabpanel-2" />
                <Tab label="Submissions" id="group-tab-3" aria-controls="group-tabpanel-3" />
              </Tabs>
            </Box>

            <TabPanel value={tabValue} index={0}>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>Project Details</Typography>
                  {group.project ? (
                    <>
                      <Typography variant="h6" color="primary" gutterBottom>
                        {group.project.title}
                      </Typography>
                      <Typography variant="body2" gutterBottom>
                        {group.project.description}
                      </Typography>
                      {group.project.domain && (
                        <Chip 
                          label={group.project.domain} 
                          size="small" 
                          sx={{ mt: 1, mr: 1 }} 
                        />
                      )}
                      {group.project.technologies?.map((tech, index) => (
                        <Chip 
                          key={index} 
                          label={tech} 
                          variant="outlined" 
                          size="small" 
                          sx={{ mt: 1, mr: 1 }} 
                        />
                      ))}
                      <Button 
                        variant="outlined" 
                        size="small" 
                        sx={{ mt: 2 }}
                        onClick={() => navigate(`/projects/${group.project._id}`)}
                      >
                        View Project
                      </Button>
                    </>
                  ) : (
                    <Typography color="text.secondary">
                      No project assigned to this group.
                    </Typography>
                  )}
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>Guide Information</Typography>
                  {group.guide ? (
                    <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
                      <Avatar 
                        sx={{ mr: 2 }}
                        src={group.guide.profilePicture}
                      >
                        {group.guide.name?.charAt(0) || 'G'}
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle1">{group.guide.name}</Typography>
                        <Typography variant="body2">
                          Department: {group.guide.department}
                        </Typography>
                        <Typography variant="body2">
                          Email: {group.guide.email}
                        </Typography>
                        {group.guide.expertise && (
                          <Box sx={{ mt: 1 }}>
                            <Typography variant="body2" gutterBottom>Expertise:</Typography>
                            {group.guide.expertise.map((exp, index) => (
                              <Chip 
                                key={index} 
                                label={exp} 
                                size="small" 
                                sx={{ mr: 0.5, mb: 0.5 }} 
                                variant="outlined" 
                              />
                            ))}
                          </Box>
                        )}
                        
                        {/* Add Remove Guide button for coordinators */}
                        {user.role === 'coordinator' && (
                          <Button 
                            variant="outlined" 
                            color="error"
                            size="small"
                            startIcon={<DeleteIcon />}
                            onClick={handleRemoveGuide}
                            sx={{ mt: 2 }}
                          >
                            Remove Guide
                          </Button>
                        )}
                      </Box>
                    </Box>
                  ) : (
                    <Typography color="text.secondary">
                      No guide assigned to this group.
                    </Typography>
                  )}
                </Grid>
                
                {group.performance && (
                  <Grid item xs={12}>
                    <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                      Performance
                    </Typography>
                    <Paper sx={{ p: 2 }}>
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          <Typography variant="body2" gutterBottom>
                            Overall Progress
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <Box sx={{ width: '100%', mr: 1 }}>
                              <LinearProgress 
                                variant="determinate" 
                                value={(group.performance.completedMilestones / group.performance.totalMilestones) * 100 || 0} 
                                sx={{ height: 8, borderRadius: 5 }}
                              />
                            </Box>
                            <Box sx={{ minWidth: 35 }}>
                              <Typography variant="body2" color="text.secondary">
                                {Math.round((group.performance.completedMilestones / group.performance.totalMilestones) * 100 || 0)}%
                              </Typography>
                            </Box>
                          </Box>
                          <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                            {group.performance.completedMilestones} of {group.performance.totalMilestones} milestones completed
                          </Typography>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <Typography variant="body2" gutterBottom>
                            Current Performance
                          </Typography>
                          <Typography variant="h5" sx={{ color: group.performance.rating >= 3 ? 'success.main' : 'warning.main' }}>
                            {group.performance.rating}/5
                          </Typography>
                          <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                            Last updated: {new Date(group.performance.lastUpdated).toLocaleDateString()}
                          </Typography>
                        </Grid>
                      </Grid>
                    </Paper>
                  </Grid>
                )}
              </Grid>
            </TabPanel>

            <TabPanel value={tabValue} index={1}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Students ({group.students?.length || 0})</Typography>
                {(user.role === 'guide' || user.role === 'coordinator') && (
                  <Button 
                    variant="contained" 
                    size="small"
                    startIcon={<PersonAddIcon />}
                    onClick={handleOpenAddStudentDialog}
                  >
                    Add Student
                  </Button>
                )}
              </Box>
              {group.students && group.students.length > 0 ? (
                <List>
                  {group.students.map((student) => (
                    <ListItem
                      key={student._id}
                      secondaryAction={
                        (user.role === 'guide' || user.role === 'coordinator') && (
                          <IconButton 
                            edge="end" 
                            aria-label="remove" 
                            onClick={() => handleRemoveStudent(student._id)}
                            color="error"
                          >
                            <PersonRemoveIcon />
                          </IconButton>
                        )
                      }
                      divider
                    >
                      <ListItemAvatar>
                        <Avatar src={student.profilePicture}>
                          {student.name?.charAt(0) || 'S'}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={student.name}
                        secondary={
                          <>
                            {student.email}<br />
                            {student.department} • {student.class}
                          </>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Alert severity="info">
                  This group doesn't have any students yet.
                </Alert>
              )}
            </TabPanel>

            <TabPanel value={tabValue} index={2}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Meetings</Typography>
                {(user.role === 'guide' && group.guide?._id === user._id) && (
                  <Button 
                    variant="contained" 
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={handleOpenMeetingDialog}
                  >
                    Schedule Meeting
                  </Button>
                )}
              </Box>
              
              {meetings && meetings.length > 0 ? (
                <List>
                  {meetings.map((meeting) => (
                    <Paper key={meeting._id} sx={{ mb: 2, p: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
                        <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                          <EventIcon />
                        </Avatar>
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography variant="h6">{meeting.title}</Typography>
                          <Typography variant="body2" color="text.secondary">
                            <AccessTimeIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5 }} />
                            {new Date(meeting.date).toLocaleString()}
                          </Typography>
                          
                          {meeting.agenda && (
                            <Typography variant="body1" sx={{ mt: 1 }}>
                              {meeting.agenda}
                            </Typography>
                          )}
                          
                          {meeting.notes && (
                            <Box sx={{ mt: 2 }}>
                              <Typography variant="subtitle2">Meeting Notes:</Typography>
                              <Typography variant="body2">
                                {meeting.notes}
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      </Box>
                    </Paper>
                  ))}
                </List>
              ) : (
                <Alert severity="info">
                  No meetings have been scheduled yet.
                </Alert>
              )}
            </TabPanel>

            <TabPanel value={tabValue} index={3}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Submissions</Typography>
                {(user.role === 'guide' || user.role === 'coordinator') && (
                  <Button 
                    variant="contained" 
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => navigate(`/submissions/create?group=${id}`)}
                  >
                    Create Submission
                  </Button>
                )}
              </Box>
              
              {submissions && submissions.length > 0 ? (
                <List>
                  {submissions.map((submission) => (
                    <Paper key={submission._id} sx={{ mb: 2, p: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
                          <Avatar sx={{ bgcolor: 'info.main', mr: 2 }}>
                            <AssignmentIcon />
                          </Avatar>
                          <Box>
                            <Typography variant="h6">{submission.title}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              Submitted on: {new Date(submission.createdAt).toLocaleDateString()} by {submission.submittedBy?.name}
                            </Typography>
                            {submission.deadline && (
                              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                <strong>Deadline:</strong> {new Date(submission.deadline).toLocaleDateString()}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                        <Chip 
                          label={submission.status} 
                          color={
                            submission.status === 'approved' ? 'success' : 
                            submission.status === 'changes_requested' ? 'warning' : 
                            'default'
                          } 
                        />
                      </Box>
                      
                      <Typography variant="body1" sx={{ mt: 2, ml: 7 }}>
                        {submission.description}
                      </Typography>
                      
                      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                        {user.role === 'student' && submission.status !== 'approved' && (
                          <Button
                            variant="contained"
                            size="small"
                            color="primary"
                            onClick={() => navigate(`/submissions/${submission._id}/response`)}
                            sx={{ mr: 1, height: '32px', minWidth: '130px' }}
                          >
                            Submit Response
                          </Button>
                        )}
                        <Button
                          variant="outlined"
                          size="small"
                          onClick={() => navigate(`/submissions/${submission._id}`)}
                          sx={{ height: '32px', minWidth: '100px' }}
                        >
                          View Details
                        </Button>
                      </Box>
                    </Paper>
                  ))}
                </List>
              ) : (
                <Alert severity="info">
                  No submissions have been created yet.
                </Alert>
              )}
            </TabPanel>
          </Paper>
        </Grid>

        {showChat && (
          <Grid item xs={12} md={4}>
            <GroupChat groupId={id} />
          </Grid>
        )}
      </Grid>

      {/* Schedule Meeting Dialog */}
      <Dialog open={openMeetingDialog} onClose={handleCloseMeetingDialog}>
        <DialogTitle>Schedule a Meeting</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Schedule a meeting with the group. All group members will be notified.
          </DialogContentText>
          <TextField
            autoFocus
            margin="dense"
            name="title"
            label="Meeting Title"
            fullWidth
            variant="outlined"
            value={meetingFormData.title}
            onChange={handleMeetingInputChange}
            required
          />
          <TextField
            margin="dense"
            name="date"
            label="Meeting Date and Time"
            type="datetime-local"
            fullWidth
            variant="outlined"
            InputLabelProps={{
              shrink: true,
            }}
            value={meetingFormData.date}
            onChange={handleMeetingInputChange}
            required
          />
          <TextField
            margin="dense"
            name="agenda"
            label="Meeting Agenda"
            fullWidth
            multiline
            rows={4}
            variant="outlined"
            value={meetingFormData.agenda}
            onChange={handleMeetingInputChange}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseMeetingDialog}>Cancel</Button>
          <Button 
            onClick={handleScheduleMeeting}
            disabled={!meetingFormData.title || !meetingFormData.date}
            variant="contained"
          >
            Schedule
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add Student Dialog */}
      <Dialog open={openAddStudentDialog} onClose={handleCloseAddStudentDialog}>
        <DialogTitle>Add Student to Group</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Select a student to add to this group.
          </DialogContentText>
          <FormControl fullWidth margin="dense">
            <InputLabel id="student-select-label">Student</InputLabel>
            <Select
              labelId="student-select-label"
              value={selectedStudent}
              label="Student"
              onChange={(e) => setSelectedStudent(e.target.value)}
            >
              {availableStudents.map((student) => (
                <MenuItem key={student._id} value={student._id}>
                  {student.name} - {student.department} ({student.class})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAddStudentDialog}>Cancel</Button>
          <Button 
            onClick={handleAddStudent} 
            disabled={!selectedStudent}
            variant="contained"
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default GroupDetail; 