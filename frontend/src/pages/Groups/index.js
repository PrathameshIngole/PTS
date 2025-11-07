import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  Avatar,
  CircularProgress,
  Paper,
  InputBase,
  IconButton,
  Divider,
  AvatarGroup,
  LinearProgress,
  Tooltip,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import { Link, useNavigate } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import CampaignIcon from '@mui/icons-material/Campaign';
import api from '../../services/api';
import BroadcastModal from '../../components/chat/BroadcastModal';

const statusColors = {
  forming: 'warning',
  active: 'success',
  completed: 'info',
  inactive: 'error'
};

const Groups = () => {
  const user = useSelector(selectCurrentUser);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]);
  const [filteredGroups, setFilteredGroups] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);

  const isGuideOrCoordinator = user && 
    (user.role || user.userRole) && 
    ['guide', 'coordinator', 'admin'].includes(user.role || user.userRole);

  useEffect(() => {
    const fetchGroups = async () => {
      setLoading(true);
      try {
        const response = await api.get('/groups');
        setGroups(response.data.data);
        setFilteredGroups(response.data.data);
      } catch (error) {
        console.error('Error fetching groups:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchGroups();
  }, []);

  useEffect(() => {
    let result = [...groups];
    
    // Apply search filter
    if (searchTerm) {
      result = result.filter(
        group => 
          group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          group.project?.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          group.guide?.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Apply status filter
    if (statusFilter) {
      result = result.filter(group => group.status === statusFilter);
    }
    
    setFilteredGroups(result);
  }, [searchTerm, statusFilter, groups]);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
  };

  const handleCreateGroup = () => {
    navigate('/groups/create');
  };

  const handleOpenBroadcastModal = () => {
    setBroadcastModalOpen(true);
  };

  const handleCloseBroadcastModal = () => {
    setBroadcastModalOpen(false);
  };

  const handleBroadcastSent = (messages) => {
    // Optional: You could show a success notification here
    setBroadcastModalOpen(false);
  };

  const calculateProgress = (group) => {
    if (!group.performance || !group.milestones || group.milestones === 0) {
      return 0;
    }
    return (group.performance.completedMilestones / group.performance.totalMilestones) * 100;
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
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Groups</Typography>
        {isGuideOrCoordinator && (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              variant="outlined"
              color="primary"
              startIcon={<CampaignIcon />}
              onClick={handleOpenBroadcastModal}
            >
              Broadcast Message
            </Button>
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddIcon />}
              onClick={handleCreateGroup}
            >
              Create New Group
            </Button>
          </Box>
        )}
      </Box>

      <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: showFilters ? 2 : 0 }}>
          <IconButton sx={{ p: '10px' }} aria-label="search">
            <SearchIcon />
          </IconButton>
          <InputBase
            sx={{ ml: 1, flex: 1 }}
            placeholder="Search groups..."
            value={searchTerm}
            onChange={handleSearchChange}
          />
          <Divider sx={{ height: 28, m: 0.5 }} orientation="vertical" />
          <Tooltip title="Toggle Filters">
            <IconButton 
              color="primary" 
              sx={{ p: '10px' }} 
              aria-label="filters"
              onClick={() => setShowFilters(!showFilters)}
            >
              <FilterListIcon />
            </IconButton>
          </Tooltip>
        </Box>

        {showFilters && (
          <Box sx={{ mt: 2 }}>
            <FormControl variant="outlined" size="small" sx={{ minWidth: 200 }}>
              <InputLabel id="status-filter-label">Status</InputLabel>
              <Select
                labelId="status-filter-label"
                id="status-filter"
                value={statusFilter}
                onChange={handleStatusFilterChange}
                label="Status"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="forming">Forming</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="completed">Completed</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </Select>
            </FormControl>
          </Box>
        )}
      </Paper>

      {filteredGroups.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 5 }}>
          <PeopleAltIcon color="disabled" sx={{ fontSize: 60 }} />
          <Typography variant="h6" color="textSecondary" sx={{ mt: 2 }}>
            No groups found
          </Typography>
          {isGuideOrCoordinator && (
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddIcon />}
              onClick={handleCreateGroup}
              sx={{ mt: 2 }}
            >
              Create New Group
            </Button>
          )}
        </Box>
      ) : (
        <Grid container spacing={3}>
          {filteredGroups.map((group) => (
            <Grid item xs={12} sm={6} md={4} key={group._id}>
              <Card sx={{ 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column',
                transition: 'transform 0.2s ease-in-out',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 4
                }
              }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Typography variant="h6" component="div" gutterBottom>
                      {group.name}
                    </Typography>
                    <Chip 
                      label={group.status} 
                      color={statusColors[group.status] || 'default'} 
                      size="small"
                    />
                  </Box>
                  
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Project: {group.project?.title || 'Not assigned'}
                  </Typography>
                  
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" gutterBottom>
                      Guide: {group.guide?.name || 'Not assigned'}
                    </Typography>
                    <Typography variant="body2">
                      Students: {group.students?.length || 0}
                    </Typography>
                  </Box>
                  
                  {group.students && group.students.length > 0 && (
                    <Box sx={{ mb: 2 }}>
                      <AvatarGroup max={5} sx={{ justifyContent: 'flex-start' }}>
                        {group.students.map((student) => (
                          <Tooltip key={student._id} title={student.name}>
                            <Avatar src={student.profilePicture} alt={student.name}>
                              {student?.name?.charAt(0) || 'S'}
                            </Avatar>
                          </Tooltip>
                        ))}
                      </AvatarGroup>
                    </Box>
                  )}
                  
                  {group.performance && (
                    <Box sx={{ mt: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2">Progress</Typography>
                        <Typography variant="body2">
                          {group.performance.completedMilestones || 0}/{group.performance.totalMilestones || 0}
                        </Typography>
                      </Box>
                      <LinearProgress 
                        variant="determinate" 
                        value={calculateProgress(group)} 
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  )}
                </CardContent>
                
                <Divider />
                
                <CardActions>
                  <Button 
                    component={Link} 
                    to={`/groups/${group._id}`}
                    startIcon={<VisibilityIcon />}
                    size="small"
                  >
                    View Details
                  </Button>
                  
                  {user.role === 'guide' && group.guide?._id === user._id && (
                    <Button 
                      startIcon={<HowToRegIcon />}
                      size="small"
                      component={Link}
                      to={`/groups/${group._id}/manage`}
                    >
                      Manage
                    </Button>
                  )}
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Broadcast Modal */}
      <BroadcastModal
        open={broadcastModalOpen}
        onClose={handleCloseBroadcastModal}
        onSend={handleBroadcastSent}
      />
    </Box>
  );
};

export default Groups; 