import React from 'react';
import {
  Box,
  Paper,
  Grid,
  Typography,
  Card,
  CardContent,
  CardActions,
  Button,
  Container,
  Divider
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import GroupIcon from '@mui/icons-material/Group';
import SchoolIcon from '@mui/icons-material/School';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';

const AdminDashboard = () => {
  const navigate = useNavigate();

  const adminCards = [
    {
      title: 'Manage Coordinators',
      description: 'Create, view, and manage coordinator accounts.',
      icon: <SupervisorAccountIcon fontSize="large" color="primary" />,
      action: () => navigate('/admin/coordinators'),
      buttonText: 'Manage Coordinators'
    },
    {
      title: 'User Management',
      description: 'View and manage all users in the system.',
      icon: <GroupIcon fontSize="large" color="primary" />,
      action: () => navigate('/admin/users'),
      buttonText: 'Manage Users'
    },
    {
      title: 'Department Settings',
      description: 'Configure departments and academic settings.',
      icon: <SchoolIcon fontSize="large" color="primary" />,
      action: () => navigate('/admin/departments'),
      buttonText: 'Manage Departments'
    },
    {
      title: 'System Reports',
      description: 'View system usage reports and analytics.',
      icon: <FormatListBulletedIcon fontSize="large" color="primary" />,
      action: () => navigate('/admin/reports'),
      buttonText: 'View Reports'
    }
  ];

  return (
    <Container maxWidth="lg">
      <Paper elevation={3} sx={{ p: 4, my: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <AdminPanelSettingsIcon color="primary" fontSize="large" sx={{ mr: 2 }} />
          <Typography variant="h4" component="h1">
            Admin Dashboard
          </Typography>
        </Box>
        
        <Typography variant="body1" color="text.secondary" gutterBottom>
          Welcome to the administrator dashboard. Here you can manage coordinators, users, and system settings.
        </Typography>
        
        <Divider sx={{ my: 3 }} />
        
        <Grid container spacing={3}>
          {adminCards.map((card, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <Card 
                variant="outlined" 
                sx={{ 
                  height: '100%', 
                  display: 'flex', 
                  flexDirection: 'column',
                  '&:hover': {
                    boxShadow: 3
                  },
                  transition: 'box-shadow 0.3s ease-in-out'
                }}
              >
                <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                  <Box sx={{ my: 2 }}>
                    {card.icon}
                  </Box>
                  <Typography variant="h6" gutterBottom>
                    {card.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {card.description}
                  </Typography>
                </CardContent>
                <CardActions sx={{ justifyContent: 'center', pb: 2 }}>
                  <Button 
                    variant="contained" 
                    onClick={card.action}
                    size="small"
                  >
                    {card.buttonText}
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Paper>
    </Container>
  );
};

export default AdminDashboard; 