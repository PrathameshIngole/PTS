import api from './api';

const projectService = {
  // Get all projects with optional filtering
  getProjects: async (filters = {}) => {
    const queryParams = new URLSearchParams();
    
    // Add filters to query params
    if (filters.status) queryParams.append('status', filters.status);
    
    // Support for specific search fields
    if (filters.search && filters.searchField) {
      // If a specific search field is specified along with a search term
      if (filters.searchField === 'Title') {
        queryParams.append('title', filters.search);
      } else if (filters.searchField === 'Guide') {
        queryParams.append('guide', filters.search);
      }
    } else if (filters.search) {
      // Fallback to general search
      queryParams.append('search', filters.search);
    }
    
    if (filters.page) queryParams.append('page', filters.page);
    if (filters.limit) queryParams.append('limit', filters.limit);
    
    console.log('API Query:', queryParams.toString()); // Log for debugging
    
    const queryString = queryParams.toString();
    return await api.get(`/projects${queryString ? `?${queryString}` : ''}`);
  },
  
  // Get project details by ID
  getProjectById: async (id) => {
    return await api.get(`/projects/${id}`);
  },
  
  // Create a new project
  createProject: async (projectData) => {
    return await api.post('/projects', projectData);
  },
  
  // Update an existing project
  updateProject: async (id, projectData) => {
    return await api.put(`/projects/${id}`, projectData);
  },
  
  // Delete a project
  deleteProject: async (id) => {
    return await api.delete(`/projects/${id}`);
  },
  
  // Add a milestone to a project
  addMilestone: async (projectId, milestoneData) => {
    return await api.post(`/projects/${projectId}/milestones`, milestoneData);
  },
  
  // Update a milestone
  updateMilestone: async (projectId, milestoneId, milestoneData) => {
    return await api.put(`/projects/${projectId}/milestones/${milestoneId}`, milestoneData);
  },
  
  // Delete a milestone
  deleteMilestone: async (projectId, milestoneId) => {
    return await api.delete(`/projects/${projectId}/milestones/${milestoneId}`);
  }
};

export default projectService; 