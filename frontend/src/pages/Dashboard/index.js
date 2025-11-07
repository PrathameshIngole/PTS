import React, { useEffect, useState } from 'react';
import { 
  Box, 
  Typography, 
  Grid, 
  Paper, 
  Button, 
  Divider, 
  CircularProgress,
  Card,
  CardContent,
  CardHeader,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Avatar,
  Alert
} from '@mui/material';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import AssignmentIcon from '@mui/icons-material/Assignment';
import GroupIcon from '@mui/icons-material/Group';
import EventNoteIcon from '@mui/icons-material/EventNote';
import ForumIcon from '@mui/icons-material/Forum';
import api from '../../services/api';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const user = useSelector(selectCurrentUser);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [projects, setProjects] = useState([]);
  const [groups, setGroups] = useState([]);
  const [recentSubmissions, setRecentSubmissions] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);

  useEffect(() => {
    // Implement a loading timeout to prevent infinite loading
    const loadingTimeout = setTimeout(() => {
      if (loading) {
        setLoading(false);
        setError('Loading timed out. Please refresh the page.');
        console.error('Dashboard loading timed out');
      }
    }, 10000); // 10 second timeout

    const fetchDashboardData = async () => {
      console.log('Fetching dashboard data...');
      console.log('Current user:', user);
      
      try {
        // Use a simplified approach - just try to fetch basic data
        console.log('Fetching projects...');
        try {
          const projectsResponse = await api.get('/projects');
          console.log('Projects response:', projectsResponse.data);
          setProjects(projectsResponse.data.data || []);
        } catch (projectErr) {
          console.error('Failed to fetch projects:', projectErr);
          setProjects([]);
        }

        console.log('Fetching groups...');
        try {
          const groupsResponse = await api.get('/groups');
          console.log('Groups response:', groupsResponse.data);
          setGroups(groupsResponse.data.data || []);
        } catch (groupErr) {
          console.error('Failed to fetch groups:', groupErr);
          setGroups([]);
        }

        // Fetch role-specific data
        if (user?.role === 'student') {
          try {
            // Get recent submissions for students
            const submissionsResponse = await api.get('/submissions?limit=5');
            setRecentSubmissions(submissionsResponse.data.data || []);
          } catch (submissionsError) {
            console.error('Error fetching submissions:', submissionsError);
            setRecentSubmissions([]);
          }
        } else if (user?.role === 'guide') {
          try {
            // Get group information for guides
            const guideGroupsResponse = await api.get('/groups?status=active');
            setRecentActivities(guideGroupsResponse.data.data || []);
          } catch (guideError) {
            console.error('Error fetching guide groups:', guideError);
            setRecentActivities([]);
          }
        } else if (user?.role === 'coordinator') {
          try {
            // Try to get system activities for coordinators
            console.log('Fetching coordinator activities...');
            try {
              const activitiesResponse = await api.get('/dashboard/activities?limit=10');
              setRecentActivities(activitiesResponse.data.data || []);
            } catch (activitiesError) {
              console.error('Error fetching dashboard activities for coordinator:', activitiesError);
              
              // Fallback: use projects as recent activities for coordinators
              console.log('Using projects as fallback activities for coordinator');
              const projectActivities = projects.map(project => ({
                _id: project._id,
                title: project.title,
                type: 'project',
                description: project.description?.substring(0, 100) || 'No description',
                createdAt: project.createdAt
              }));
              setRecentActivities(projectActivities);
            }
          } catch (coordError) {
            console.error('Error in coordinator data fetching:', coordError);
            setRecentActivities([]);
          }
        }

        // Success! Clear any error and stop loading
        setError(null);
      } catch (err) {
        console.error('Dashboard data fetch error:', err);
        setError('Failed to load dashboard data. Please refresh the page.');
      } finally {
        setLoading(false);
        clearTimeout(loadingTimeout); // Clear the timeout
      }
    };

    // Only fetch data if user exists
    if (user) {
      fetchDashboardData();
    } else {
      console.log('No user data available');
      setLoading(false);
      clearTimeout(loadingTimeout);
    }

    // Cleanup function
    return () => clearTimeout(loadingTimeout);
  }, [user]);

  // If still loading after 3 seconds, show additional debug info
  const [showDebugInfo, setShowDebugInfo] = useState(false);
  
  useEffect(() => {
    const debugTimeout = setTimeout(() => {
      if (loading) {
        setShowDebugInfo(true);
      }
    }, 3000);
    
    return () => clearTimeout(debugTimeout);
  }, [loading]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>Loading dashboard...</Typography>
        
        {showDebugInfo && (
          <Box sx={{ mt: 3, maxWidth: '80%' }}>
            <Alert severity="info">
              Debug info: Loading is taking longer than expected.
              {user ? ` User role: ${user.role}` : ' No user data available.'}
            </Alert>
            <Button 
              variant="contained" 
              onClick={() => window.location.reload()}
              sx={{ mt: 2 }}
            >
              Refresh Page
            </Button>
          </Box>
        )}
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
        <Button 
          variant="contained" 
          onClick={() => window.location.reload()}
        >
          Refresh Page
        </Button>
      </Box>
    );
  }

  if (!user) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="warning">
          User information is not available. This could be because you're not logged in
          or because there was an error loading your data.
        </Alert>
        <Button 
          variant="contained" 
          component={Link}
          to="/login"
          sx={{ mt: 2 }}
        >
          Go to Login
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Welcome, {user.name || 'User'}!
      </Typography>
      
      <Typography variant="subtitle1" color="textSecondary" gutterBottom>
        {user.role === 'student' 
          ? `Student • ${user.department || 'Department not set'}`
          : user.role === 'guide' 
            ? `Guide • ${user.department || 'Department not set'}` 
            : user.role === 'admin'
              ? 'Administrator'
              : 'Coordinator'}
      </Typography>

      <Divider sx={{ my: 2 }} />

      <Grid container spacing={3}>
        {/* Summary Cards */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', height: 140 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography color="textSecondary" gutterBottom>
                Projects
              </Typography>
              <AssignmentIcon color="primary" />
            </Box>
            <Typography component="p" variant="h4">
              {projects.length}
            </Typography>
            <Box sx={{ mt: 'auto' }}>
              <Button 
                component={Link} 
                to="/projects" 
                color="primary" 
                size="small"
              >
                View all projects
              </Button>
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', height: 140 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography color="textSecondary" gutterBottom>
                Groups
              </Typography>
              <GroupIcon color="primary" />
            </Box>
            <Typography component="p" variant="h4">
              {groups.length}
            </Typography>
            <Box sx={{ mt: 'auto' }}>
              <Button 
                component={Link} 
                to="/groups" 
                color="primary" 
                size="small"
              >
                View all groups
              </Button>
            </Box>
          </Paper>
        </Grid>

        {/* Recent Projects */}
        <Grid item xs={12}>
          <Card>
            <CardHeader title="Recent Projects" />
            <CardContent>
              {projects.length > 0 ? (
                <List>
                  {projects.slice(0, 3).map((project) => (
                    <ListItem 
                      key={project._id}
                      component={Link}
                      to={`/projects/${project._id}`}
                      sx={{ 
                        cursor: 'pointer',
                        '&:hover': {
                          backgroundColor: 'action.hover',
                        },
                      }}
                    >
                      <ListItemIcon>
                        <AssignmentIcon color="primary" />
                      </ListItemIcon>
                      <ListItemText
                        primary={project.title}
                        secondary={
                          <>
                            <Typography component="span" variant="body2">
                              {project.description?.substring(0, 100)}
                              {project.description?.length > 100 ? '...' : ''}
                            </Typography>
                          </>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography variant="body1">No projects found</Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Groups */}
        <Grid item xs={12}>
          <Card>
            <CardHeader title="Recent Groups" />
            <CardContent>
              {groups.length > 0 ? (
                <List>
                  {groups.slice(0, 3).map((group) => (
                    <ListItem 
                      key={group._id}
                      component={Link}
                      to={`/groups/${group._id}`}
                      sx={{ 
                        cursor: 'pointer',
                        '&:hover': {
                          backgroundColor: 'action.hover',
                        },
                      }}
                    >
                      <ListItemIcon>
                        <GroupIcon color="primary" />
                      </ListItemIcon>
                      <ListItemText
                        primary={group.name}
                        secondary={
                          <>
                            <Typography component="span" variant="body2">
                              {group.description?.substring(0, 100)}
                              {group.description?.length > 100 ? '...' : ''}
                            </Typography>
                          </>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography variant="body1">No groups found</Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Activities */}
        <Grid item xs={12}>
          <Card>
            <CardHeader title="Recent Activities" />
            <CardContent>
              {recentActivities.length > 0 ? (
                <List>
                  {recentActivities.map((activity) => (
                    <ListItem key={activity._id}>
                      <ListItemIcon>
                        <Avatar sx={{ bgcolor: 'primary.main' }}>
                          {activity.type === 'submission' ? 'S' : 
                           activity.type === 'group' ? 'G' : 
                           activity.type === 'project' ? 'P' : 'A'}
                        </Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary={activity.title || 'Untitled Activity'}
                        secondary={
                          <>
                            <Typography component="span" variant="body2">
                              {activity.createdAt ? new Date(activity.createdAt).toLocaleDateString() : 'No date'}
                            </Typography>
                            {activity.description && (
                              <>
                                <br />
                                <Typography component="span" variant="body2" color="textSecondary">
                                  {activity.description}
                                </Typography>
                              </>
                            )}
                          </>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography variant="body1">No recent activities</Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard; 