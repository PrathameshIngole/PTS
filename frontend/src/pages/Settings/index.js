import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Tabs,
  Tab,
  Divider,
  TextField,
  Button,
  Alert,
  Snackbar,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Switch,
  FormControlLabel,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle
} from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import NotificationsIcon from '@mui/icons-material/Notifications';
import SecurityIcon from '@mui/icons-material/Security';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { useSelector, useDispatch } from 'react-redux';
import { logOut } from '../../redux/slices/authSlice';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

function TabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`settings-tabpanel-${index}`}
      aria-labelledby={`settings-tab-${index}`}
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

const Settings = () => {
  const [value, setValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  // Password change form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Notification settings
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    projectUpdates: true,
    groupMessages: true,
    systemAnnouncements: true,
    deadlineReminders: true
  });

  // Delete account form
  const [deleteAccountPassword, setDeleteAccountPassword] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleTabChange = (event, newValue) => {
    setValue(newValue);
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm({
      ...passwordForm,
      [name]: value
    });
  };

  const handleTogglePasswordVisibility = (field) => {
    if (field === 'current') {
      setShowPassword(!showPassword);
    } else {
      setShowNewPassword(!showNewPassword);
    }
  };

  const handleNotificationChange = (e) => {
    const { name, checked } = e.target;
    setNotificationSettings({
      ...notificationSettings,
      [name]: checked
    });
  };

  const handleDeleteDialogOpen = () => {
    setDeleteDialogOpen(true);
  };

  const handleDeleteDialogClose = () => {
    setDeleteDialogOpen(false);
    setDeleteAccountPassword('');
  };

  const handleCloseSnackbar = () => {
    setSnackbar({
      ...snackbar,
      open: false
    });
  };

  const validatePasswordForm = () => {
    if (!passwordForm.currentPassword) {
      setSnackbar({
        open: true,
        message: 'Current password is required',
        severity: 'error'
      });
      return false;
    }

    if (!passwordForm.newPassword) {
      setSnackbar({
        open: true,
        message: 'New password is required',
        severity: 'error'
      });
      return false;
    }

    if (passwordForm.newPassword.length < 6) {
      setSnackbar({
        open: true,
        message: 'New password must be at least 6 characters',
        severity: 'error'
      });
      return false;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setSnackbar({
        open: true,
        message: 'Passwords do not match',
        severity: 'error'
      });
      return false;
    }

    return true;
  };

  const handleChangePassword = async () => {
    if (!validatePasswordForm()) {
      return;
    }

    setLoading(true);
    try {
      await api.put('/profile/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });

      setSnackbar({
        open: true,
        message: 'Password changed successfully',
        severity: 'success'
      });

      // Reset the form
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      setShowPassword(false);
      setShowNewPassword(false);
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.response?.data?.message || 'Failed to change password',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotificationSettings = async () => {
    setLoading(true);
    try {
      await api.put('/settings/notifications', notificationSettings);
      setSnackbar({
        open: true,
        message: 'Notification settings updated successfully',
        severity: 'success'
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: 'Failed to update notification settings',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deleteAccountPassword) {
      setSnackbar({
        open: true,
        message: 'Please enter your password to confirm account deletion',
        severity: 'error'
      });
      return;
    }

    setLoading(true);
    try {
      await api.delete('/profile', {
        data: { password: deleteAccountPassword }
      });

      setSnackbar({
        open: true,
        message: 'Your account has been deleted',
        severity: 'success'
      });

      // Log out the user
      setTimeout(() => {
        dispatch(logOut());
        navigate('/login');
      }, 2000);
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.response?.data?.message || 'Failed to delete account',
        severity: 'error'
      });
    } finally {
      setLoading(false);
      handleDeleteDialogClose();
    }
  };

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

      <Typography variant="h4" gutterBottom>
        Account Settings
      </Typography>
      <Typography variant="body1" color="textSecondary" paragraph>
        Manage your account settings and preferences
      </Typography>

      <Paper elevation={3} sx={{ mt: 3 }}>
        <Tabs
          value={value}
          onChange={handleTabChange}
          aria-label="settings tabs"
          centered
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab icon={<LockIcon />} label="Security" />
          <Tab icon={<NotificationsIcon />} label="Notifications" />
          <Tab icon={<DeleteIcon />} label="Delete Account" />
        </Tabs>

        {/* Security Tab */}
        <TabPanel value={value} index={0}>
          <Typography variant="h6" gutterBottom>
            Change Password
          </Typography>
          <Typography variant="body2" color="textSecondary" paragraph>
            It's a good idea to use a strong password that you're not using elsewhere
          </Typography>

          <Divider sx={{ mb: 3 }} />

          <Box component="form" sx={{ maxWidth: 500 }}>
            <TextField
              fullWidth
              margin="normal"
              label="Current Password"
              name="currentPassword"
              type={showPassword ? 'text' : 'password'}
              value={passwordForm.currentPassword}
              onChange={handlePasswordChange}
              InputProps={{
                endAdornment: (
                  <Button
                    onClick={() => handleTogglePasswordVisibility('current')}
                    sx={{ minWidth: 'auto' }}
                  >
                    {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </Button>
                ),
              }}
            />
            <TextField
              fullWidth
              margin="normal"
              label="New Password"
              name="newPassword"
              type={showNewPassword ? 'text' : 'password'}
              value={passwordForm.newPassword}
              onChange={handlePasswordChange}
              InputProps={{
                endAdornment: (
                  <Button
                    onClick={() => handleTogglePasswordVisibility('new')}
                    sx={{ minWidth: 'auto' }}
                  >
                    {showNewPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </Button>
                ),
              }}
            />
            <TextField
              fullWidth
              margin="normal"
              label="Confirm New Password"
              name="confirmPassword"
              type={showNewPassword ? 'text' : 'password'}
              value={passwordForm.confirmPassword}
              onChange={handlePasswordChange}
            />

            <Button
              variant="contained"
              color="primary"
              onClick={handleChangePassword}
              disabled={loading}
              sx={{ mt: 3 }}
            >
              {loading ? <CircularProgress size={24} /> : 'Change Password'}
            </Button>
          </Box>
        </TabPanel>

        {/* Notifications Tab */}
        <TabPanel value={value} index={1}>
          <Typography variant="h6" gutterBottom>
            Notification Preferences
          </Typography>
          <Typography variant="body2" color="textSecondary" paragraph>
            Control what notifications you receive
          </Typography>

          <Divider sx={{ mb: 3 }} />

          <List>
            <ListItem>
              <ListItemIcon>
                <NotificationsIcon />
              </ListItemIcon>
              <ListItemText 
                primary="Email Notifications" 
                secondary="Receive notifications via email"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={notificationSettings.emailNotifications}
                    onChange={handleNotificationChange}
                    name="emailNotifications"
                    color="primary"
                  />
                }
                label=""
              />
            </ListItem>
            <Divider />
            <ListItem>
              <ListItemText 
                primary="Project Updates" 
                secondary="Receive notifications about project status changes"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={notificationSettings.projectUpdates}
                    onChange={handleNotificationChange}
                    name="projectUpdates"
                    color="primary"
                  />
                }
                label=""
              />
            </ListItem>
            <Divider />
            <ListItem>
              <ListItemText 
                primary="Group Messages" 
                secondary="Receive notifications about new messages in your groups"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={notificationSettings.groupMessages}
                    onChange={handleNotificationChange}
                    name="groupMessages"
                    color="primary"
                  />
                }
                label=""
              />
            </ListItem>
            <Divider />
            <ListItem>
              <ListItemText 
                primary="System Announcements" 
                secondary="Receive important system-wide announcements"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={notificationSettings.systemAnnouncements}
                    onChange={handleNotificationChange}
                    name="systemAnnouncements"
                    color="primary"
                  />
                }
                label=""
              />
            </ListItem>
            <Divider />
            <ListItem>
              <ListItemText 
                primary="Deadline Reminders" 
                secondary="Receive reminders about upcoming deadlines"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={notificationSettings.deadlineReminders}
                    onChange={handleNotificationChange}
                    name="deadlineReminders"
                    color="primary"
                  />
                }
                label=""
              />
            </ListItem>
          </List>

          <Button
            variant="contained"
            color="primary"
            onClick={handleSaveNotificationSettings}
            disabled={loading}
            sx={{ mt: 3 }}
          >
            {loading ? <CircularProgress size={24} /> : 'Save Preferences'}
          </Button>
        </TabPanel>

        {/* Delete Account Tab */}
        <TabPanel value={value} index={2}>
          <Typography variant="h6" gutterBottom>
            Delete Account
          </Typography>
          <Typography variant="body2" color="textSecondary" paragraph>
            Once you delete your account, there is no going back. Please be certain.
          </Typography>

          <Divider sx={{ mb: 3 }} />

          <Alert severity="warning" sx={{ mb: 3 }}>
            <Typography variant="body2">
              <strong>Warning:</strong> This action is irreversible. All your data, including projects, submissions, and personal information will be permanently deleted.
            </Typography>
          </Alert>

          <Button
            variant="contained"
            color="error"
            startIcon={<DeleteIcon />}
            onClick={handleDeleteDialogOpen}
            sx={{ mt: 2 }}
          >
            Delete My Account
          </Button>

          {/* Delete Account Confirmation Dialog */}
          <Dialog
            open={deleteDialogOpen}
            onClose={handleDeleteDialogClose}
          >
            <DialogTitle>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <DeleteIcon color="error" />
                Confirm Account Deletion
              </Box>
            </DialogTitle>
            <DialogContent>
              <DialogContentText>
                Are you absolutely sure you want to delete your account? This action cannot be undone.
              </DialogContentText>
              <TextField
                autoFocus
                margin="dense"
                label="Enter your password to confirm"
                type="password"
                fullWidth
                value={deleteAccountPassword}
                onChange={(e) => setDeleteAccountPassword(e.target.value)}
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={handleDeleteDialogClose} color="primary">
                Cancel
              </Button>
              <Button 
                onClick={handleDeleteAccount} 
                color="error" 
                disabled={loading}
              >
                {loading ? <CircularProgress size={24} /> : 'Delete My Account'}
              </Button>
            </DialogActions>
          </Dialog>
        </TabPanel>
      </Paper>
    </Box>
  );
};

export default Settings; 