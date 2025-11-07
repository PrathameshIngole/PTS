const { validationResult } = require('express-validator');

/**
 * Middleware to validate request data using express-validator
 * @param {Array} validations - Array of express-validator validation chains
 */
exports.validate = (validations) => {
  return async (req, res, next) => {
    try {
      // Execute all validations
      for (let validation of validations) {
        await validation.run(req);
      }

      // Get validation errors
      const errors = validationResult(req);
      
      // If no errors, continue
      if (errors.isEmpty()) {
        return next();
      }

      // Format validation errors
      const formattedErrors = errors.array().map(err => ({
        field: err.param,
        value: err.value ? (
          typeof err.value === 'string' 
            ? err.value.length > 100 ? err.value.substring(0, 100) + '...' : err.value
            : typeof err.value === 'object' ? '[Object]' : String(err.value)
        ) : 'undefined',
        message: err.msg
      }));

      // Return validation errors
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: formattedErrors
      });
    } catch (error) {
      next(error);
    }
  };
}; 