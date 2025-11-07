/**
 * Utility functions for validation
 */

/**
 * Validates if a string is a valid MongoDB ObjectID
 * @param {string} id - The ID to validate
 * @returns {boolean} - True if valid, false otherwise
 */
export const isValidObjectId = (id) => {
  if (!id || typeof id !== 'string') return false;
  
  // Check for undefined/null strings
  if (id === 'undefined' || id === 'null') return false;
  
  // Check for empty string
  if (id.trim() === '') return false;
  
  // MongoDB ObjectIDs are 24 hex characters
  return /^[0-9a-fA-F]{24}$/.test(id);
};

/**
 * Validates an email address format
 * @param {string} email - The email to validate
 * @returns {boolean} - True if valid, false otherwise
 */
export const isValidEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validates if a password meets the minimum requirements
 * @param {string} password - The password to validate
 * @param {Object} options - Validation options
 * @param {number} options.minLength - Minimum password length (default: 8)
 * @returns {boolean} - True if valid, false otherwise
 */
export const isValidPassword = (password, options = { minLength: 8 }) => {
  if (!password || typeof password !== 'string') return false;
  
  return password.length >= options.minLength;
};

/**
 * Validates text input to prevent XSS attacks
 * @param {string} text - The text to validate
 * @returns {boolean} - True if safe, false otherwise
 */
export const isSafeText = (text) => {
  if (!text || typeof text !== 'string') return false;
  
  // Check for potentially dangerous script tags
  if (/<script\b[^>]*>[\s\S]*?<\/script>/gi.test(text)) return false;
  
  return true;
};

export default {
  isValidObjectId,
  isValidEmail,
  isValidPassword,
  isSafeText
}; 