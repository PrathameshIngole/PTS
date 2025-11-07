const express = require('express');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const projectRoutes = require('./project.routes');
const groupRoutes = require('./group.routes');
const submissionRoutes = require('./submission.routes');
const meetingRoutes = require('./meeting.routes');
const forumRoutes = require('./forum.routes');
const profileRoutes = require('./profile.routes');
const notificationRoutes = require('./notifications.routes');
const reportRoutes = require('./report.routes');
const formRoutes = require('./form.routes');
const chatRoutes = require('./chat.routes');
const uploadRoutes = require('./upload.routes');

const router = express.Router();

// API Routes
router.use('/api/auth', authRoutes);
router.use('/api/users', userRoutes);
router.use('/api/projects', projectRoutes);
router.use('/api/groups', groupRoutes);
router.use('/api/submissions', submissionRoutes);
router.use('/api/meetings', meetingRoutes);
router.use('/api/forum', forumRoutes);
router.use('/api/profile', profileRoutes);
router.use('/api/notifications', notificationRoutes);
router.use('/api/reports', reportRoutes);
router.use('/api/forms', formRoutes);
router.use('/api/chat', chatRoutes);
router.use('/api/uploads', uploadRoutes);

module.exports = router; 