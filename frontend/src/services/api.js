import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add this right after imports
const DEBUG_AUTH = true; // Set to false in production

// Function to set auth token
export const setAuthToken = (token) => {
  if (token) {
    if (DEBUG_AUTH) console.log('Setting auth token:', token.substring(0, 15) + '...');
    
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    localStorage.setItem('token', token);
  } else {
    if (DEBUG_AUTH) console.log('Removing auth token');
    
    delete api.defaults.headers.common['Authorization'];
    localStorage.removeItem('token');
  }
};

// Check if token exists in localStorage and set it
const token = localStorage.getItem('token');
if (token) {
  setAuthToken(token);
}

// Add a request interceptor to ensure token is included in every request
api.interceptors.request.use(
  (config) => {
    // Check for direct undefined/null ID patterns in the URL
    if (config.url && (
      config.url.includes('/undefined') || 
      config.url.includes('/null') ||
      config.url.endsWith('/undefined') || 
      config.url.endsWith('/null')
    )) {
      console.error('Blocked request with invalid ID:', config.url);
      
      // Create a custom error that will be caught in the catch blocks
      return Promise.reject(new Error('Invalid ID in request URL'));
    }
    
    // Get the latest token from localStorage
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
      if (DEBUG_AUTH) {
        console.log('Using token from localStorage for request:', config.url);
      }
    }
    
    // Ensure that all calls include the /api prefix if they don't already have it
    if (config.url && !config.url.startsWith('/api/') && !config.url.startsWith('http')) {
      config.url = `/api${config.url}`;
      console.log('Added /api prefix to URL:', config.url);
    }
    
    // Special handling for auth routes
    if (config.url.startsWith('/auth/')) {
      config.url = `/api${config.url}`;
      console.log('Fixed auth route URL:', config.url);
    }
    
    // Validate MongoDB IDs in the URL paths
    if (config.url && config.url.includes('/')) {
      const urlParts = config.url.split('/');
      const potentialIds = urlParts.filter(part => 
        // MongoDB ObjectID pattern: 24 hex characters
        /^[0-9a-fA-F]{24}$/.test(part) ||
        // Check for undefined or null strings
        part === 'undefined' || 
        part === 'null'
      );
      
      // If we found potentially problematic IDs
      if (potentialIds.includes('undefined') || potentialIds.includes('null')) {
        console.error('Invalid ID detected in request URL:', config.url);
        
        // Create a custom error
        const error = new Error('Invalid ID parameter (undefined or null)');
        error.config = config;
        error.isInvalidIdError = true;
        
        // Reject the request before it's sent
        return Promise.reject(error);
      }
    }
    
    // Log request details in development
    if (DEBUG_AUTH) {
      console.log('API Request:', {
        url: config.url,
        method: config.method,
        hasAuthHeader: !!config.headers.Authorization
      });
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor
api.interceptors.response.use(
  (response) => {
    // Log successful response
    console.log(`API Response from ${response.config.url}`, {
      status: response.status,
      data: response.data
    });
    
    // Handle successful responses
    if (DEBUG_AUTH && response.config.url.includes('/auth/')) {
      console.log('Auth API Response:', {
        status: response.status,
        url: response.config.url,
        hasUserData: response.data && response.data.user ? 'yes' : 'no'
      });
    }
    return response;
  },
  (error) => {
    // Log errors in development
    if (DEBUG_AUTH) {
      console.error('API Error:', {
        url: error.config?.url,
        status: error.response?.status,
        message: error.response?.data?.message || error.message
      });
      
      // Handle 401 Unauthorized errors
      if (error.response?.status === 401) {
        console.warn('Authentication error detected. Token may be invalid or expired.');
      }
    }
    
    // Prepare error details for logging
    const errorDetails = {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      statusText: error.response?.statusText,
      message: error.response?.data?.message || error.message
    };
    
    console.error('API Error Details:', errorDetails);
    
    // Check if the error is a timeout
    if (error.code === 'ECONNABORTED') {
      console.error('Request timeout - API call took too long to respond');
    }
    
    // Log the full error for debugging in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Full API Error:', error);
    }
    
    // Handle authentication errors
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      console.warn('Authentication error:', error.response.data);
      
      // Check if this is a chat-related endpoint - don't logout for these
      const isChatEndpoint = error.config && error.config.url && 
        (error.config.url.includes('/chat/') || error.config.url.includes('/messages'));
      
      // Only redirect to login if we have a token (user was logged in) and it's not a chat endpoint
      if (localStorage.getItem('token') && !isChatEndpoint) {
        // For delete operations, don't redirect
        const isDelete = error.config && error.config.method === 'delete';
        if (!isDelete) {
          // Clear token
          console.log('Auth error - clearing token and redirecting to login');
          setAuthToken(null);
          
          // Wait a moment before redirecting to allow pending operations to complete
          setTimeout(() => {
            // Only redirect if we're not already on the login page
            if (!window.location.pathname.includes('/login')) {
              // Store a message for the login screen
              sessionStorage.setItem('auth_error', 'Your session has expired. Please log in again.');
              // Redirect to login page
              window.location.href = '/login';
            }
          }, 100);
        }
      }
    }
    
    return Promise.reject(error);
  }
);

// File upload functions
export const uploadFiles = async (files, onUploadProgress) => {
  const formData = new FormData();
  
  // Add files to form data
  if (Array.isArray(files)) {
    files.forEach(file => formData.append('files', file));
  } else if (files instanceof File) {
    formData.append('files', files);
  }
  
  const config = {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    onUploadProgress
  };
  
  const response = await axios.post('/api/uploads', formData, config);
  return response.data;
};

// Get file by ID
export const getFileById = async (fileId) => {
  try {
    // Create absolute URL to ensure proper file access
    const baseUrl = process.env.REACT_APP_API_URL || window.location.origin;
    const url = `${baseUrl}/api/uploads/files/${fileId}`;
    
    console.log('Opening file URL:', url);
    
    // Open in new tab - this avoids navigation issues
    window.open(url, '_blank');
    return { success: true };
  } catch (error) {
    console.error('Error accessing file:', error);
    return { 
      success: false, 
      message: error.response?.data?.message || 'Error accessing file' 
    };
  }
};

// Get direct file URL with proper domain
export const getFileUrl = (fileId) => {
  const baseUrl = process.env.REACT_APP_API_URL || window.location.origin;
  
  // For debugging
  console.log('getFileUrl called with:', fileId);
  
  // If fileId is an object (entire file object was passed)
  if (typeof fileId === 'object') {
    // Check if it has an _id property
    if (fileId._id) {
      const url = `${baseUrl}/api/uploads/files/${fileId._id}`;
      console.log('Using ID path:', url);
      return url;
    }
    // If it has path property that includes filename
    else if (fileId.path) {
      // Extract the filename from the path
      const filename = fileId.path.split(/[\/\\]/).pop();
      const url = `${baseUrl}/api/uploads/file/${filename}`;
      console.log('Using filename from path:', url);
      return url;
    }
    // If it has filename property
    else if (fileId.filename) {
      const url = `${baseUrl}/api/uploads/file/${fileId.filename}`;
      console.log('Using filename property:', url);
      return url;
    }
    // Otherwise use the originalname or name
    else if (fileId.originalname || fileId.name) {
      const url = `${baseUrl}/api/uploads/file/${fileId.originalname || fileId.name}`;
      console.log('Using originalname property:', url);
      return url;
    }
  }
  
  // If fileId is a string (just the ID was passed)
  const url = `${baseUrl}/api/uploads/files/${fileId}`;
  console.log('Using ID string:', url);
  return url;
};

// Check if file exists
export const checkFileExists = async (filepath) => {
  const response = await axios.get(`/api/uploads/check-file?filepath=${encodeURIComponent(filepath)}`);
  return response.data;
};

export default api; 