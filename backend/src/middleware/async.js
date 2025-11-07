/**
 * Async handler to wrap async functions
 * This eliminates the need for try/catch blocks in controller functions
 * @param {Function} fn - The async function to wrap
 * @returns {Function} - The wrapped function with error handling
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler; 