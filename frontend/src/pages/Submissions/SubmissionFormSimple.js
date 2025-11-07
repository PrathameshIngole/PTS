import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Alert,
  CircularProgress
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import api from '../../services/api';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

const SubmissionFormSimple = () => {
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [groups, setGroups] = useState([]);
  
  // Fetch necessary data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');
      
      try {
        console.log('Simple Form: Fetching groups');
        const groupsResponse = await api.get('/api/groups');
        const groups = groupsResponse.data.data || [];
        
        console.log('Simple Form: Groups fetched:', groups.length);
        
        // Log all groups to help users with manual form
        console.log('=== AVAILABLE GROUPS ===');
        groups.forEach(group => {
          let projectId = '';
          if (group.project) {
            if (typeof group.project === 'object') {
              projectId = group.project._id;
            } else {
              projectId = group.project;
            }
          }
          console.log(`Group: ${group.name} | ID: ${group._id} | Project ID: ${projectId}`);
        });
        console.log('=====================');
        
        // Create a global reference to help users
        window.projectGroups = groups.map(group => {
          let projectId = '';
          if (group.project) {
            if (typeof group.project === 'object') {
              projectId = group.project._id;
            } else {
              projectId = group.project;
            }
          }
          return {
            name: group.name,
            id: group._id,
            projectId
          };
        });
        console.log('Global reference created as window.projectGroups');
        
        setGroups(groups);
        setLoading(false);
      } catch (err) {
        console.error('Simple Form: Error fetching data:', err);
        setError(`Failed to fetch required data: ${err.response?.data?.message || err.message}`);
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log('Form submitted');
    
    // Get values directly from the form
    const formElement = document.getElementById('pure-html-form');
    const titleInput = document.getElementById('title-input');
    const descriptionInput = document.getElementById('description-input');
    const groupSelect = document.getElementById('group-select');
    
    const title = titleInput ? titleInput.value : '';
    const description = descriptionInput ? descriptionInput.value : '';
    const groupId = groupSelect ? groupSelect.value : '';
    
    // Validate
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    
    if (!description.trim()) {
      setError('Description is required');
      return;
    }
    
    if (!groupId) {
      setError('Group is required');
      return;
    }
    
    // Find the selected group to get its project
    const selectedGroup = groups.find(g => g._id === groupId);
    if (!selectedGroup) {
      setError('Invalid group selected');
      return;
    }
    
    // Get project ID from group
    let projectId;
    if (selectedGroup.project) {
      if (typeof selectedGroup.project === 'object') {
        projectId = selectedGroup.project._id;
      } else {
        projectId = selectedGroup.project;
      }
    }
    
    if (!projectId) {
      setError('No project associated with this group');
      return;
    }
    
    setSubmitting(true);
    setError('');
    setSuccess('');
    
    // Create payload
    const payload = {
      title: title.trim(),
      description: description.trim(),
      project: projectId,
      group: groupId,
      attachments: [],
      bypassValidation: true,
      forceCreate: true
    };
    
    console.log('Submitting data:', {
      ...payload, 
      description: payload.description.substring(0, 20) + '...'
    });
    
    try {
      const response = await api.post('/api/submissions', payload);
      console.log('Submission created successfully:', response.data);
      
      setSuccess('Submission created successfully!');
      setTimeout(() => {
        navigate(`/submissions/${response.data.data._id}`);
      }, 2000);
    } catch (err) {
      console.error('Error creating submission:', err);
      setError(`Failed to submit: ${err.response?.data?.message || err.message}`);
    } finally {
      setSubmitting(false);
    }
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
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
          sx={{ mr: 2 }}
        >
          Back
        </Button>
        <Typography variant="h4">
          Create New Submission
        </Typography>
      </Box>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
      )}
      
      {success && (
        <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>
      )}

      <Alert severity="warning" sx={{ mb: 3 }}>
        If you can't type in the form, try our alternative submission method below the form.
      </Alert>
      
      <Paper sx={{ p: 3 }}>
        <form 
          id="pure-html-form" 
          onSubmit={handleSubmit} 
          action="/api/submissions" 
          method="POST"
        >
          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="title-input" style={{ fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
              Title *
            </label>
            <input
              type="text"
              id="title-input"
              name="title-input"
              defaultValue=""
              onClick={(e) => console.log('Title clicked')}
              onFocus={(e) => console.log('Title focused')}
              onBlur={(e) => console.log('Title blurred with value:', e.target.value)}
              style={{ 
                width: '100%', 
                padding: '10px', 
                border: '1px solid #ccc', 
                borderRadius: '4px',
                fontSize: '16px',
                boxSizing: 'border-box' 
              }}
              placeholder="Enter submission title"
              autoComplete="off"
            />
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="description-input" style={{ fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
              Description *
            </label>
            <textarea
              id="description-input"
              name="description-input"
              defaultValue=""
              onClick={(e) => console.log('Description clicked')}
              onFocus={(e) => console.log('Description focused')}
              onBlur={(e) => console.log('Description blurred with value:', e.target.value?.substring(0, 20) + (e.target.value?.length > 20 ? '...' : ''))}
              style={{ 
                width: '100%', 
                padding: '10px', 
                border: '1px solid #ccc', 
                borderRadius: '4px',
                fontSize: '16px',
                minHeight: '120px',
                fontFamily: 'inherit',
                boxSizing: 'border-box',
                resize: 'vertical'
              }}
              placeholder="Enter submission description"
              rows={5}
            />
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label htmlFor="group-select" style={{ fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
              Group *
            </label>
            <select
              id="group-select"
              name="group"
              style={{ 
                width: '100%', 
                padding: '10px', 
                border: '1px solid #ccc', 
                borderRadius: '4px',
                fontSize: '16px',
                backgroundColor: 'white'
              }}
            >
              <option value="">Select a group</option>
              {groups.map(group => (
                <option key={group._id} value={group._id}>
                  {group.name} {group.project?.title ? `(${group.project.title})` : ''}
                </option>
              ))}
            </select>
            <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#666' }}>
              Selecting a group will automatically select its associated project
            </p>
          </div>
          
          <div style={{ marginTop: '30px', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => navigate(-1)}
              style={{ 
                padding: '10px 20px',
                marginRight: '10px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                backgroundColor: 'white',
                cursor: 'pointer'
              }}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ 
                padding: '10px 20px',
                backgroundColor: '#1976d2',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </form>
      </Paper>

      {/* Ultimate backup: iframe fallback approach */}
      <Paper sx={{ p: 3, mt: 4 }}>
        <Typography variant="h6" gutterBottom color="error">
          Alternative Submission Method
        </Typography>
        <Typography variant="body2" paragraph>
          If you cannot type in the form above, please use this alternative method:
        </Typography>
        
        <iframe
          src="/iframe-form.html"
          style={{
            width: '100%',
            height: '500px',
            border: '1px solid #ccc',
            borderRadius: '4px',
          }}
          title="Alternative Submission Form"
        />
        
        <Typography variant="body2" paragraph sx={{ mt: 2 }}>
          <strong>Instructions:</strong> Fill out the form in the iframe above and click "Submit Form". 
          The form in the iframe is completely separate from React and should work regardless of any React issues.
        </Typography>
      </Paper>

      {/* Fourth method: Direct function execution */}
      <Paper sx={{ p: 3, mt: 4, bgcolor: '#ffebee' }}>
        <Typography variant="h6" gutterBottom color="error">
          Emergency Direct Submission
        </Typography>
        <Typography variant="body2" paragraph>
          As a last resort, use this method to create a submission with minimal required information:
        </Typography>
        
        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="emergency-title" style={{ fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
            Title *
          </label>
          <input
            id="emergency-title"
            style={{ 
              width: '100%', 
              padding: '10px', 
              border: '1px solid #ccc', 
              borderRadius: '4px',
              fontSize: '16px',
              boxSizing: 'border-box'
            }}
            placeholder="Enter submission title"
          />
        </div>
        
        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="emergency-description" style={{ fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
            Description *
          </label>
          <textarea
            id="emergency-description"
            style={{ 
              width: '100%', 
              padding: '10px', 
              border: '1px solid #ccc', 
              borderRadius: '4px',
              fontSize: '16px',
              minHeight: '120px',
              boxSizing: 'border-box'
            }}
            placeholder="Enter submission description"
            rows={5}
          />
        </div>
        
        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="emergency-group" style={{ fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
            Group ID *
          </label>
          <select
            id="emergency-group"
            style={{ 
              width: '100%', 
              padding: '10px', 
              border: '1px solid #ccc', 
              borderRadius: '4px',
              fontSize: '16px',
              backgroundColor: 'white'
            }}
            onChange={(e) => {
              const selectedOption = e.target.options[e.target.selectedIndex];
              const projectId = selectedOption.getAttribute('data-project-id');
              if (projectId) {
                document.getElementById('emergency-project').value = projectId;
              }
            }}
          >
            <option value="">Select a group</option>
            {groups.map(group => {
              let projectId = '';
              if (group.project) {
                if (typeof group.project === 'object') {
                  projectId = group.project._id;
                } else {
                  projectId = group.project;
                }
              }
              return (
                <option key={group._id} value={group._id} data-project-id={projectId}>
                  {group.name}
                </option>
              );
            })}
          </select>
        </div>
        
        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="emergency-project" style={{ fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
            Project ID (auto-filled)
          </label>
          <input
            id="emergency-project"
            style={{ 
              width: '100%', 
              padding: '10px', 
              border: '1px solid #ccc', 
              borderRadius: '4px',
              fontSize: '16px',
              backgroundColor: '#f5f5f5',
              boxSizing: 'border-box'
            }}
            readOnly
          />
        </div>
        
        <button
          onClick={() => {
            const title = document.getElementById('emergency-title').value.trim();
            const description = document.getElementById('emergency-description').value.trim();
            const groupId = document.getElementById('emergency-group').value;
            const projectId = document.getElementById('emergency-project').value;
            
            if (!title) {
              alert('Title is required');
              return;
            }
            
            if (!description) {
              alert('Description is required');
              return;
            }
            
            if (!groupId) {
              alert('Group is required');
              return;
            }
            
            if (!projectId) {
              alert('Project ID is required');
              return;
            }
            
            // Create payload
            const payload = {
              title,
              description,
              group: groupId,
              project: projectId,
              attachments: [],
              bypassValidation: true,
              forceCreate: true
            };
            
            // Send directly with fetch API
            fetch('/api/submissions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': localStorage.getItem('token') ? `Bearer ${localStorage.getItem('token')}` : ''
              },
              body: JSON.stringify(payload)
            })
            .then(response => {
              if (!response.ok) {
                return response.text().then(text => {
                  throw new Error(`Error (${response.status}): ${text}`);
                });
              }
              return response.json();
            })
            .then(data => {
              alert('Submission successful! Redirecting...');
              setTimeout(() => {
                window.location.href = `/submissions/${data.data._id}`;
              }, 1000);
            })
            .catch(error => {
              console.error('Error submitting:', error);
              alert(`Error: ${error.message}`);
            });
          }}
          style={{ 
            width: '100%',
            padding: '15px',
            backgroundColor: '#d32f2f',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontSize: '18px',
            fontWeight: 'bold',
            cursor: 'pointer',
            marginTop: '16px'
          }}
        >
          EMERGENCY SUBMIT
        </button>
      </Paper>
    </Box>
  );
};

export default SubmissionFormSimple; 