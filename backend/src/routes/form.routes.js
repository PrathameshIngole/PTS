const express = require('express');
const {
  createForm,
  getForms,
  getForm,
  updateForm,
  deleteForm,
  submitFormResponse,
  getFormResponses,
  getMyFormResponse,
  allocateGuides,
  createDefaultForm,
  getActiveFormsForStudents,
  searchUsers,
  removeGuides,
  deleteFormResponse,
  getResponsesByNames
} = require('../controllers/form.controller');

// Import auth middleware correctly
const auth = require('../middleware/auth');
const { protect, authorize } = auth;

const router = express.Router();

// Protect all routes
router.use(protect);

// Get form responses by student names - accessible to all authenticated users
router.get('/responses/by-names', getResponsesByNames);

// Base routes for forms
router.route('/')
  .get(authorize('coordinator'), getForms)
  .post(authorize('coordinator'), createForm);

// Create default form
router.route('/default')
  .post(authorize('coordinator'), createDefaultForm);

// Get active forms for students
router.route('/active')
  .get(authorize('student'), getActiveFormsForStudents);

// Search for users by email (for auto-suggestion) - must be before /:id routes to avoid conflicts
router.route('/users/search')
  .get(authorize('coordinator'), searchUsers);

// Form routes by ID
router.route('/:id')
  .get(getForm)
  .put(authorize('coordinator'), updateForm)
  .delete(authorize('coordinator'), deleteForm);

// Response routes
router.route('/:id/responses')
  .get(authorize('coordinator'), getFormResponses)
  .post(authorize('student'), submitFormResponse);

// Delete form response
router.route('/:id/responses/:responseId')
  .delete(authorize('coordinator'), deleteFormResponse);

// Get my response
router.route('/:id/responses/me')
  .get(authorize('student'), getMyFormResponse);

// Allocate guides
router.route('/:id/allocate')
  .post(authorize('coordinator'), allocateGuides);

// Remove guides
router.route('/:id/remove-guides')
  .post(authorize('coordinator'), removeGuides);

module.exports = router; 