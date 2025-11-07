import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated, selectCurrentUser } from '../../redux/slices/authSlice';
import PropTypes from 'prop-types';

/**
 * ProtectedRoute component that restricts access to routes based on authentication
 * and optionally user roles.
 */
const ProtectedRoute = ({ children, requiredRole }) => {
  const location = useLocation();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectCurrentUser);

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If a specific role is required and user doesn't have it, redirect to unauthorized
  if (requiredRole) {
    // Check if requiredRole is an array or a single string
    if (Array.isArray(requiredRole)) {
      // If it's an array, check if user's role is in the array
      if (!requiredRole.includes(user?.role)) {
        return <Navigate to="/unauthorized" state={{ allowedRoles: requiredRole }} replace />;
      }
    } else {
      // If it's a single string, check direct equality
      if (user?.role !== requiredRole) {
        return <Navigate to="/unauthorized" state={{ allowedRoles: [requiredRole] }} replace />;
      }
    }
  }

  // If children is a function, pass the user to it
  if (typeof children === 'function') {
    return children({ user });
  }

  // User is authenticated and has required role if specified
  return children;
};

ProtectedRoute.propTypes = {
  children: PropTypes.oneOfType([
    PropTypes.node,
    PropTypes.func
  ]).isRequired,
  requiredRole: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.arrayOf(PropTypes.string)
  ])
};

export default ProtectedRoute; 