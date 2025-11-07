import api from './api';

const userService = {
  // Get all users
  getUsers: async () => {
    return await api.get('/api/users');
  },
  
  // Get user by ID
  getUserById: async (id) => {
    return await api.get(`/api/users/${id}`);
  },
  
  // Get all guides
  getGuides: async () => {
    return await api.get('/api/users/guides');
  },
  
  // Get guide specializations
  getGuideSpecializations: async () => {
    return await api.get('/api/users/guides/specializations');
  },
  
  // Get all students
  getStudents: async () => {
    return await api.get('/api/users/students');
  },
  
  // Search users by name
  searchUsers: async (query) => {
    return await api.get(`/api/users/search?query=${encodeURIComponent(query)}`);
  },
  
  // Search guides for autocomplete
  searchGuides: async (query) => {
    return await api.get(`/api/users/guides/search?query=${encodeURIComponent(query)}`);
  },
  
  // Search students for autocomplete
  searchStudents: async (query) => {
    return await api.get(`/api/users/students/search?query=${encodeURIComponent(query)}`);
  },
  
  // Search coordinators for autocomplete
  searchCoordinators: async (query) => {
    return await api.get(`/api/users/coordinators/search?query=${encodeURIComponent(query)}`);
  },
  
  // Bulk update guide specializations
  bulkUpdateGuideSpecializations: async (guidesData) => {
    return await api.put('/api/users/guides/bulk-update-specializations', {
      guides: guidesData
    });
  },
  
  // Fix guide specializations directly
  fixGuideSpecializations: async () => {
    return await api.put('/api/users/guides/fix-specializations');
  }
};

export default userService; 