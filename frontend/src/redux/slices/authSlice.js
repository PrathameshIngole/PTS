import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import jwt_decode from 'jwt-decode';
import { setAuthToken } from '../../services/api';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Helper to get initial auth state from local storage
// eslint-disable-next-line no-unused-vars
const getInitialUser = async () => {
  const token = localStorage.getItem('token');
  if (token) {
    try {
      const decodedToken = jwt_decode(token);
      // Check if token is expired
      if (decodedToken.exp * 1000 < Date.now()) {
        localStorage.removeItem('token');
        return null;
      }
      
      // Set the token in axios headers
      setAuthToken(token);
      
      // Fetch full user data
      try {
        const response = await axios.get(`${API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        return response.data.user;
      } catch (error) {
        console.error('Failed to fetch user data:', error);
        localStorage.removeItem('token');
        return null;
      }
    } catch (error) {
      localStorage.removeItem('token');
      return null;
    }
  }
  return null;
};

// Async thunk for login
export const login = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/auth/login`, credentials);
      
      // Store the token for subsequent requests
      const { token, user } = response.data;
      
      // Log the user object to check for correct properties
      console.log('Login successful, user data:', {
        id: user._id,
        name: user.name,
        role: user.role
      });
      
      setAuthToken(token);
      localStorage.setItem('token', token);
      
      return response.data;
    } catch (error) {
      console.error('Login error:', error.response?.data || error.message);
      return rejectWithValue(error.response?.data || { message: error.message });
    }
  }
);

// Async thunk for registration
export const register = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/auth/register`, userData);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to register'
      );
    }
  }
);

// Async thunk for refreshing auth state
export const refresh = createAsyncThunk(
  'auth/refresh',
  async (_, { rejectWithValue }) => {
    try {
      // Get token from localStorage
      const token = localStorage.getItem('token');
      
      if (!token) {
        console.log('No token found in localStorage for refresh');
        return rejectWithValue({ message: 'Authentication required' });
      }
      
      // Check if token is expired before making the request
      try {
        const decodedToken = jwt_decode(token);
        console.log('Decoded token:', {
          userId: decodedToken.id || decodedToken._id || decodedToken.userId || 'none',
          name: decodedToken.name || 'none',
          role: decodedToken.role || 'none',
          department: decodedToken.department || 'none',
          exp: decodedToken.exp ? new Date(decodedToken.exp * 1000).toISOString() : 'none'
        });
        
        // Check if token is expired
        if (decodedToken.exp * 1000 < Date.now()) {
          console.log('Token is expired, removing from localStorage');
          localStorage.removeItem('token');
          setAuthToken(null);
          return rejectWithValue({ message: 'Session expired' });
        }
        
        // Set token in the API headers
        setAuthToken(token);
        
        try {
          // Attempt to get current user with the token
          const response = await axios.get(`${API_URL}/auth/me`, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          });
          
          // Log raw response for debugging
          console.log('Raw auth/me response:', response.data);
          
          // Validate the response data and ensure proper structure
          if (!response.data || !response.data.user) {
            console.error('Invalid or missing user data from /auth/me endpoint');
            // Try to use cached user data first
            const cachedUser = JSON.parse(localStorage.getItem('userData') || 'null');
            if (cachedUser && cachedUser.name && cachedUser.name !== 'User') {
              console.log('Using cached user data:', cachedUser);
              return { token, user: cachedUser };
            }
            // Fall back to token data if no cached data
            const fallbackUser = {
              _id: decodedToken.id || decodedToken._id,
              name: decodedToken.name,
              email: decodedToken.email,
              role: decodedToken.role,
              department: decodedToken.department,
              class: decodedToken.class
            };
            console.log('Using fallback user data from token:', fallbackUser);
            return { token, user: fallbackUser };
          }
          
          const userData = response.data.user;
          console.log('Refresh successful, user data:', userData);
          
          // Cache the user data
          localStorage.setItem('userData', JSON.stringify(userData));
          
          return { token, user: userData };
          
        } catch (apiError) {
          console.error('Error fetching user data from /auth/me:', apiError);
          // Only use fallback if we really need to
          const existingUser = JSON.parse(localStorage.getItem('userData') || 'null');
          if (existingUser && existingUser.name && existingUser.name !== 'User') {
            console.log('Using cached user data:', existingUser);
            return { token, user: existingUser };
          }
          
          // Create fallback user as last resort
          const fallbackUser = {
            _id: decodedToken.id || decodedToken._id || decodedToken.userId,
            name: decodedToken.name || decodedToken.username || existingUser?.name || 'User',
            role: decodedToken.role || existingUser?.role,
            email: decodedToken.email || existingUser?.email,
            department: decodedToken.department || existingUser?.department || 'Department not set'
          };
          
          console.log('Using fallback user data:', fallbackUser);
          return { token, user: fallbackUser };
        }
      } catch (tokenError) {
        console.error('Error decoding token:', tokenError);
        localStorage.removeItem('token');
        setAuthToken(null);
        return rejectWithValue({ message: 'Invalid token' });
      }
    } catch (error) {
      console.error('Token refresh error:', error.response?.data || error.message);
      
      // Add specific error message based on status code
      let errorMessage = 'Session expired';
      if (error.response) {
        if (error.response.status === 401) {
          errorMessage = 'Authentication expired';
        } else if (error.response.status === 500) {
          errorMessage = 'Server error during authentication';
        }
      }
      
      // Clear invalid token
      localStorage.removeItem('token');
      setAuthToken(null);
      
      return rejectWithValue(error.response?.data || { message: errorMessage });
    }
  }
);

// Async thunk for logout
export const logOut = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      // Clear token from API
      setAuthToken(null);
      return { success: true };
    } catch (error) {
      return rejectWithValue('Failed to logout');
    }
  }
);

// Initial state
const initialState = {
  user: null, // We'll set this after fetching
  token: localStorage.getItem('token') || null,
  isAuthenticated: false, // We'll set this after fetching
  loading: true, // Start with loading true
  error: null,
  registrationSuccess: false,
};

// Create slice
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    resetError: (state) => {
      state.error = null;
    },
    resetRegistrationSuccess: (state) => {
      state.registrationSuccess = false;
    },
    setCredentials: (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;
      if (action.payload.token) {
        localStorage.setItem('token', action.payload.token);
        setAuthToken(action.payload.token);
      }
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Login cases
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
        state.loading = false;
        // Cache user data for fallback
        localStorage.setItem('userData', JSON.stringify(action.payload.user));
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
    
    // Register cases
    builder
      .addCase(register.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.registrationSuccess = false;
      })
      .addCase(register.fulfilled, (state) => {
        state.loading = false;
        state.registrationSuccess = true;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
    
    // Refresh cases
    builder
      .addCase(refresh.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(refresh.fulfilled, (state, action) => {
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
        state.loading = false;
      })
      .addCase(refresh.rejected, (state) => {
        state.loading = false;
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
      });
    
    // Logout cases
    builder
      .addCase(logOut.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
      });
  },
});

// Export actions and reducer
export const { resetError, resetRegistrationSuccess, setCredentials, setLoading } = authSlice.actions;

// Export selectors
export const selectCurrentUser = (state) => state.auth.user;
export const selectToken = (state) => state.auth.token;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectAuthLoading = (state) => state.auth.loading;
export const selectAuthError = (state) => state.auth.error;
export const selectRegistrationSuccess = (state) => state.auth.registrationSuccess;

export default authSlice.reducer; 