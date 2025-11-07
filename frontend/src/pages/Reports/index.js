import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  CircularProgress,
  Alert,
  Select,
  MenuItem,
  FormControl,
  InputLabel
} from '@mui/material';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import api from '../../services/api';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
} from 'chart.js';
import { Bar, Pie, Line } from 'react-chartjs-2';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);

const Reports = () => {
  const user = useSelector(selectCurrentUser);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [groupData, setGroupData] = useState(null);

  // Fetch groups based on user role
  useEffect(() => {
    const fetchGroups = async () => {
      try {
        let response;
        if (user.role === 'coordinator') {
          response = await api.get('/groups');
        } else if (user.role === 'guide') {
          response = await api.get('/groups?guide=' + user._id);
        }
        
        if (response.data.data.length > 0) {
          setGroups(response.data.data);
          setSelectedGroup(response.data.data[0]._id);
        }
      } catch (err) {
        setError('Failed to fetch groups');
        console.error('Error fetching groups:', err);
      }
    };

    fetchGroups();
  }, [user]);

  // Fetch group progress data
  useEffect(() => {
    const fetchGroupData = async () => {
      if (!selectedGroup) return;

      setLoading(true);
      try {
        const response = await api.get(`/groups/${selectedGroup}/progress`);
        setGroupData(response.data.data);
      } catch (err) {
        setError('Failed to fetch group progress data');
        console.error('Error fetching group progress:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchGroupData();
  }, [selectedGroup]);

  const handleGroupChange = (event) => {
    setSelectedGroup(event.target.value);
  };

  if (loading && !groupData) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box p={3}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  // Chart data for submission status
  const submissionStatusData = {
    labels: ['Pending', 'Approved', 'Changes Requested', 'Resubmitted'],
    datasets: [
      {
        label: 'Submission Status',
        data: [
          groupData?.submissionStatus?.pending || 0,
          groupData?.submissionStatus?.approved || 0,
          groupData?.submissionStatus?.changes_requested || 0,
          groupData?.submissionStatus?.resubmitted || 0
        ],
        backgroundColor: [
          'rgba(255, 206, 86, 0.6)',
          'rgba(75, 192, 192, 0.6)',
          'rgba(255, 99, 132, 0.6)',
          'rgba(54, 162, 235, 0.6)'
        ],
        borderColor: [
          'rgba(255, 206, 86, 1)',
          'rgba(75, 192, 192, 1)',
          'rgba(255, 99, 132, 1)',
          'rgba(54, 162, 235, 1)'
        ],
        borderWidth: 1
      }
    ]
  };

  // Chart data for milestone completion
  const milestoneData = {
    labels: groupData?.milestones?.map(m => m.title) || [],
    datasets: [
      {
        label: 'Completion Percentage',
        data: groupData?.milestones?.map(m => m.completionPercentage) || [],
        backgroundColor: 'rgba(75, 192, 192, 0.6)',
        borderColor: 'rgba(75, 192, 192, 1)',
        borderWidth: 1
      }
    ]
  };

  // Chart data for activity timeline
  const activityData = {
    labels: groupData?.activityTimeline?.map(a => new Date(a.date).toLocaleDateString()) || [],
    datasets: [
      {
        label: 'Activities',
        data: groupData?.activityTimeline?.map(a => a.count) || [],
        fill: false,
        backgroundColor: 'rgba(54, 162, 235, 0.6)',
        borderColor: 'rgba(54, 162, 235, 1)',
        tension: 0.1
      }
    ]
  };

  return (
    <Box p={3}>
      <Typography variant="h4" gutterBottom>
        Group Progress Reports
      </Typography>

      <FormControl fullWidth sx={{ mb: 3 }}>
        <InputLabel>Select Group</InputLabel>
        <Select
          value={selectedGroup}
          onChange={handleGroupChange}
          label="Select Group"
        >
          {groups.map((group) => (
            <MenuItem key={group._id} value={group._id}>
              {group.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <Grid container spacing={3}>
        {/* Submission Status Chart */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Submission Status Distribution
            </Typography>
            <Box height={300}>
              <Pie data={submissionStatusData} />
            </Box>
          </Paper>
        </Grid>

        {/* Milestone Progress Chart */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Milestone Completion Progress
            </Typography>
            <Box height={300}>
              <Bar
                data={milestoneData}
                options={{
                  scales: {
                    y: {
                      beginAtZero: true,
                      max: 100
                    }
                  }
                }}
              />
            </Box>
          </Paper>
        </Grid>

        {/* Activity Timeline Chart */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Activity Timeline
            </Typography>
            <Box height={300}>
              <Line
                data={activityData}
                options={{
                  scales: {
                    y: {
                      beginAtZero: true
                    }
                  }
                }}
              />
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Reports; 