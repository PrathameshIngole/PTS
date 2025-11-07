import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Avatar,
  Button,
  TextField,
  Divider,
  Chip,
  CircularProgress,
  Alert,
  Snackbar,
  Card,
  CardContent,
  IconButton,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar
} from '@mui/material';
import { styled } from '@mui/material/styles';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import api from '../../services/api';
import {
  Person as PersonIcon,
  School as SchoolIcon,
  Group as GroupIcon,
  Assignment as AssignmentIcon,
  Email as EmailIcon,
  Phone as PhoneIcon
} from '@mui/icons-material';

// Styled components
const ProfileAvatar = styled(Avatar)(({ theme }) => ({
  width: 120,
  height: 120,
  border: `3px solid ${theme.palette.primary.main}`,
  boxShadow: theme.shadows[3],
  position: 'relative'
}));

const UploadButton = styled('input')({
  display: 'none',
});

function TabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`profile-tabpanel-${index}`}
      aria-labelledby={`profile-tab-${index}`}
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

const Profile = () => {
  const currentUser = useSelector(selectCurrentUser);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    department: '',
    specialization: '',
    bio: '',
    phone: ''
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });
  const [tabValue, setTabValue] = useState(0);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/profile');
      setProfile(response.data.data);
      setFormData({
        name: response.data.data.user.name || '',
        email: response.data.data.user.email || '',
        department: response.data.data.user.department || '',
        specialization: response.data.data.user.specialization || '',
        bio: response.data.data.user.bio || '',
        phone: response.data.data.user.phone || ''
      });
      setLoading(false);
    } catch (error) {
      console.error('Error fetching profile:', error);
      setSnackbar({
        open: true,
        message: 'Error loading profile',
        severity: 'error'
      });
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await api.put('/profile', formData);
      setProfile({
        ...profile,
        user: response.data.data
      });
      setEditing(false);
      setSnackbar({
        open: true,
        message: 'Profile updated successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      setSnackbar({
        open: true,
        message: 'Error updating profile',
        severity: 'error'
      });
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('profileImage', file);

    try {
      setLoading(true);
      const response = await api.post('/profile/avatar', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setProfile({
        ...profile,
        user: {
          ...profile.user,
          profilePicture: response.data.data.profilePicture
        }
      });
      setSnackbar({
        open: true,
        message: 'Profile picture updated successfully',
        severity: 'success'
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: 'Failed to update profile picture',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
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
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity}>
          {snackbar.message}
        </Alert>
      </Snackbar>

      <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Avatar sx={{ width: 100, height: 100, mr: 2 }}>
              <PersonIcon sx={{ fontSize: 60 }} />
            </Avatar>
            <Box>
              <Typography variant="h4">{profile.user.name}</Typography>
              <Typography variant="subtitle1" color="textSecondary">
                {profile.user.role.charAt(0).toUpperCase() + profile.user.role.slice(1)}
              </Typography>
            </Box>
          </Box>
          {!editing ? (
            <Button
              variant="contained"
              startIcon={<EditIcon />}
              onClick={() => setEditing(true)}
            >
              Edit Profile
            </Button>
          ) : (
            <Box>
              <Button
                variant="contained"
                color="primary"
                startIcon={<SaveIcon />}
                onClick={handleSubmit}
                sx={{ mr: 1 }}
              >
                Save
              </Button>
              <Button
                variant="outlined"
                color="secondary"
                startIcon={<CancelIcon />}
                onClick={() => setEditing(false)}
              >
                Cancel
              </Button>
            </Box>
          )}
        </Box>

        <Divider sx={{ my: 3 }} />

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <form onSubmit={handleSubmit}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Name"
                    name="name"
                    value={editing ? formData.name : profile.user.name}
                    onChange={handleInputChange}
                    disabled={!editing}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Email"
                    name="email"
                    value={editing ? formData.email : profile.user.email}
                    onChange={handleInputChange}
                    disabled={!editing}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Department"
                    name="department"
                    value={editing ? formData.department : profile.user.department || 'Not set'}
                    onChange={handleInputChange}
                    disabled={!editing}
                  />
                </Grid>
                {currentUser.role === 'guide' && (
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Specialization"
                      name="specialization"
                      value={editing ? formData.specialization : profile.user.specialization || 'Not set'}
                      onChange={handleInputChange}
                      disabled={!editing}
                    />
                  </Grid>
                )}
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Bio"
                    name="bio"
                    multiline
                    rows={4}
                    value={editing ? formData.bio : profile.user.bio || 'No bio added'}
                    onChange={handleInputChange}
                    disabled={!editing}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Phone"
                    name="phone"
                    value={editing ? formData.phone : profile.user.phone || 'Not set'}
                    onChange={handleInputChange}
                    disabled={!editing}
                  />
                </Grid>
              </Grid>
            </form>
          </Grid>

          <Grid item xs={12} md={6}>
            {profile.user.role === 'student' && profile.group && (
              <Card sx={{ mb: 2 }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    <GroupIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                    Current Group
                  </Typography>
                  <Typography variant="body1">
                    Group: {profile.group.name}
                  </Typography>
                  <Typography variant="body1">
                    Project: {profile.group.project.title}
                  </Typography>
                  <Typography variant="body1">
                    Guide: {profile.group.guide.name}
                  </Typography>
                </CardContent>
              </Card>
            )}

            {profile.user.role === 'guide' && (
              <Card sx={{ mb: 2 }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    <SchoolIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                    Guide Statistics
                  </Typography>
                  <Typography variant="body1">
                    Total Groups: {profile.groups?.length || 0}
                  </Typography>
                  <Typography variant="body1">
                    Total Students: {profile.totalStudents || 0}
                  </Typography>
                  {profile.groups && profile.groups.length > 0 && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="subtitle1" gutterBottom>
                        Assigned Groups:
                      </Typography>
                      <List>
                        {profile.groups.map((group) => (
                          <ListItem key={group._id}>
                            <ListItemAvatar>
                              <Avatar>
                                <GroupIcon />
                              </Avatar>
                            </ListItemAvatar>
                            <ListItemText
                              primary={group.name}
                              secondary={`${group.students.length} students • ${group.project.title}`}
                            />
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  )}
                </CardContent>
              </Card>
            )}

            {profile.user.role === 'coordinator' && profile.stats && (
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    <AssignmentIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                    Department Statistics
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="body1">
                        Total Projects: {profile.stats.totalProjects}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body1">
                        Total Groups: {profile.stats.totalGroups}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body1">
                        Total Students: {profile.stats.totalStudents}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body1">
                        Total Guides: {profile.stats.totalGuides}
                      </Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            )}
          </Grid>
        </Grid>
      </Paper>

      {/* Additional Profile Sections */}
      <Paper elevation={3} sx={{ p: 0 }}>
        <Tabs
          value={tabValue}
          onChange={handleTabChange}
          aria-label="profile tabs"
          centered
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="Activity" />
          <Tab label="Projects" />
          <Tab label="Groups" />
          {currentUser.role === 'student' && <Tab label="Submissions" />}
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Typography variant="h6" gutterBottom>Recent Activity</Typography>
          {loading ? (
            <CircularProgress />
          ) : (
            <Card>
              <CardContent>
                <Typography variant="body1" color="textSecondary">
                  No recent activity to display.
                </Typography>
              </CardContent>
            </Card>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Typography variant="h6" gutterBottom>Projects</Typography>
          {loading ? (
            <CircularProgress />
          ) : (
            <Card>
              <CardContent>
                <Typography variant="body1" color="textSecondary">
                  No projects to display.
                </Typography>
              </CardContent>
            </Card>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Typography variant="h6" gutterBottom>Groups</Typography>
          {loading ? (
            <CircularProgress />
          ) : (
            <Card>
              <CardContent>
                <Typography variant="body1" color="textSecondary">
                  No groups to display.
                </Typography>
              </CardContent>
            </Card>
          )}
        </TabPanel>

        {currentUser.role === 'student' && (
          <TabPanel value={tabValue} index={3}>
            <Typography variant="h6" gutterBottom>Submissions</Typography>
            {loading ? (
              <CircularProgress />
            ) : (
              <Card>
                <CardContent>
                  <Typography variant="body1" color="textSecondary">
                    No submissions to display.
                  </Typography>
                </CardContent>
              </Card>
            )}
          </TabPanel>
        )}
      </Paper>
    </Box>
  );
};

export default Profile; 