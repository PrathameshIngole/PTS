require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');
const path = require('path');
const fs = require('fs');
const { handleUploadError } = require('./middlewares/upload');
const { createServer } = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const serveIndex = require('serve-index');

// Import routes
const routes = require('./routes');
const errorHandler = require('./middleware/error');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 5001;

// Connect to MongoDB
connectDB();

// Create HTTP server
const httpServer = createServer(app);

// Create Socket.IO server
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// Socket.io authentication middleware
io.use((socket, next) => {
  try {
    if (socket.handshake.auth && socket.handshake.auth.token) {
      const token = socket.handshake.auth.token;
      jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
          console.error('Socket auth error:', err.message);
          socket.user = null; // Set a null user instead of failing
          next(); // Allow connection without user data
        } else {
          socket.user = decoded;
          console.log('Socket authenticated for user:', decoded.id || decoded._id || 'unknown ID');
          next();
        }
      });
    } else {
      console.warn('Socket connection without token');
      socket.user = null; // Set a null user
      next(); // Allow connection without user data
    }
  } catch (error) {
    console.error('Unexpected socket auth error:', error);
    socket.user = null;
    next();
  }
});

// Socket.io connection handler
io.on('connection', (socket) => {
  const userId = socket.user?.id || socket.user?._id || 'unauthenticated';
  console.log('User connected:', userId);
  
  // Join room for the group
  const { groupId } = socket.handshake.query;
  if (groupId) {
    socket.join(groupId);
    console.log(`User ${userId} joined group ${groupId}`);
  }

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('User disconnected:', userId);
    if (groupId) {
      socket.leave(groupId);
      console.log(`User ${userId} left group ${groupId}`);
    }
  });
});

// Make io accessible to our routes
app.set('io', io);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(morgan('dev'));

// Simple test route
app.get('/api/test', (req, res) => {
  res.json({ message: 'API is working' });
});

// Use Routes
app.use('/', routes);

// Handle file upload errors
app.use(handleUploadError);

// Define uploadDir in global scope
const uploadDir = path.join(__dirname, '../uploads');

// Setup upload directories at server startup
const setupUploadDirectories = () => {
  const subDirs = ['images', 'documents', 'other', 'files'];
  
  // Create main uploads directory if it doesn't exist
  if (!fs.existsSync(uploadDir)) {
    console.log(`Creating main uploads directory: ${uploadDir}`);
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  
  // Create each subdirectory
  subDirs.forEach(dir => {
    const fullPath = path.join(uploadDir, dir);
    if (!fs.existsSync(fullPath)) {
      console.log(`Creating uploads subdirectory: ${fullPath}`);
      fs.mkdirSync(fullPath, { recursive: true });
    }
  });
  
  console.log('Upload directories setup complete');
};

// Call setup function
setupUploadDirectories();

// Add file debugging route
app.get('/api/debug-uploads', (req, res) => {
  const files = [];
  
  // Main directory
  try {
    const mainFiles = fs.readdirSync(uploadDir);
    files.push({
      directory: 'uploads',
      path: uploadDir,
      files: mainFiles,
      exists: true
    });
    
    // Subdirectories
    ['images', 'documents', 'other', 'files'].forEach(dir => {
      const dirPath = path.join(uploadDir, dir);
      try {
        if (fs.existsSync(dirPath)) {
          const dirFiles = fs.readdirSync(dirPath);
          files.push({
            directory: dir,
            path: dirPath,
            files: dirFiles,
            exists: true
          });
        } else {
          files.push({
            directory: dir,
            path: dirPath,
            exists: false
          });
        }
      } catch (err) {
        files.push({
          directory: dir,
          path: dirPath,
          error: err.message,
          exists: false
        });
      }
    });
    
    res.json({
      success: true,
      files
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Error accessing upload directories',
      error: err.message
    });
  }
});

// Serve static files from uploads directory with improved logging
app.use('/uploads', express.static(uploadDir, {
  setHeaders: (res, filePath) => {
    console.log(`[Static File] Serving: ${filePath}`);
    
    // Set appropriate content type based on file extension
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.jpg' || ext === '.jpeg') {
      res.set('Content-Type', 'image/jpeg');
    } else if (ext === '.png') {
      res.set('Content-Type', 'image/png');
    } else if (ext === '.pdf') {
      res.set('Content-Type', 'application/pdf');
    }
    
    // Set additional headers for viewing in browser
    res.set('Content-Disposition', `inline; filename="${path.basename(filePath)}"`);
    res.set('Cache-Control', 'public, max-age=86400');
  }
}));

// Also serve through /api/uploads for compatibility
app.use('/api/uploads', express.static(uploadDir, {
  setHeaders: (res, filePath) => {
    // Same header settings as above
    console.log(`[API Static File] Serving: ${filePath}`);
    
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.jpg' || ext === '.jpeg') {
      res.set('Content-Type', 'image/jpeg');
    } else if (ext === '.png') {
      res.set('Content-Type', 'image/png');
    } else if (ext === '.pdf') {
      res.set('Content-Type', 'application/pdf');
    }
    
    res.set('Content-Disposition', `inline; filename="${path.basename(filePath)}"`);
    res.set('Cache-Control', 'public, max-age=86400');
  }
}));

// Add explicit route for checking if upload directory is accessible
app.get('/api/uploads/check', (req, res) => {
  const uploadPath = path.join(__dirname, '../uploads');
  
  try {
    // Check if the directory exists
    const stats = require('fs').statSync(uploadPath);
    if (stats.isDirectory()) {
      res.json({
        success: true,
        message: 'Upload directory is accessible',
        path: uploadPath
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Upload path exists but is not a directory'
      });
    }
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Error accessing upload directory',
      error: err.message
    });
  }
});

// Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/projects', require('./routes/project.routes'));
app.use('/api/groups', require('./routes/group.routes'));
app.use('/api/submissions', require('./routes/submission.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/forum', require('./routes/forum.routes'));
app.use('/api/chat', require('./routes/chat.routes'));
app.use('/api/forms', require('./routes/form.routes'));
app.use('/api/uploads', require('./routes/upload.routes'));

// Use error handling middleware - must be after routes
app.use(errorHandler);

// Start server
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app; // For testing purposes 