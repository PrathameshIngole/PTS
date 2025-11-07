const { verifyToken } = require('../config/jwt');
const User = require('../models/User');

/**
 * Middleware to protect routes - verify user is authenticated
 */
exports.protect = async (req, res, next) => {
  try {
    let token;

    // Get token from Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Check if token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    try {
      // Verify token
      const decoded = verifyToken(token);

      // Get user from database
      const user = await User.findById(decoded._id).select('-password');

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not found.',
        });
      }

      // Add user to request object
      req.user = user;
      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Authentication invalid. Please log in again.',
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware to restrict access to specific roles
 * @param  {...String} roles - The allowed roles
 */
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role ${req.user.role} is not authorized to access this resource.`,
      });
    }

    next();
  };
};

/**
 * Middleware to check if user is the author/owner of a resource
 * @param {Model} model - Mongoose model
 * @param {String} paramName - Name of parameter in route
 * @param {String} ownerField - Field in model that stores the owner ID
 */
exports.isOwner = (model, paramName, ownerField = 'author') => {
  return async (req, res, next) => {
    try {
      // Get resource ID from params
      const id = req.params[paramName];

      // Find resource in database
      const resource = await model.findById(id);

      if (!resource) {
        return res.status(404).json({
          success: false,
          message: 'Resource not found.',
        });
      }

      // Check if user is the owner of the resource
      const isOwner = resource[ownerField].toString() === req.user._id.toString();
      
      // Check if user is a coordinator or admin (they can access any resource)
      const isCoordinator = req.user.role === 'coordinator';
      const isAdmin = req.user.role === 'admin';

      if (!isOwner && !isCoordinator && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to access this resource.',
        });
      }

      req.resource = resource;
      next();
    } catch (error) {
      next(error);
    }
  };
}; 