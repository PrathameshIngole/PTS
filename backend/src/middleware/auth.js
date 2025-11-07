const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('./async');

/**
 * Protect routes - Verify JWT token and add user to request
 */
exports.protect = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    // Get token from header
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies?.token) {
    // Get token from cookie if available
    token = req.cookies.token;
  }

  // Make sure token exists
  if (!token) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check if decoded has an ID
    if (!decoded.id && !decoded._id) {
      console.log('Decoded token has no ID:', decoded);
      return next(new ErrorResponse('Invalid token structure', 401));
    }

    // Get user from the token
    const userId = decoded.id || decoded._id;
    const user = await User.findById(userId).select('-password');

    if (!user) {
      console.log(`User not found with ID: ${userId}`);
      
      // Set a minimal user object to prevent crashes
      req.user = {
        id: userId,
        role: decoded.role || 'student',
        name: decoded.name || 'Unknown User',
        email: decoded.email || 'unknown@example.com'
      };
      
      next();
      return;
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }
});

/**
 * Authorize by role - Only allow users with specified roles
 * @param {...string} roles - Roles to authorize
 */
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ErrorResponse('User not found in request', 500));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new ErrorResponse(
          `User role ${req.user.role} is not authorized to access this route`,
          403
        )
      );
    }
    next();
  };
}; 