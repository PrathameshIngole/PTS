const express = require('express');
const router = express.Router();
const { uploadFile } = require('../middlewares/upload');
const { protect } = require('../middlewares/auth');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const File = require('../models/File');

/**
 * @route   POST /api/uploads
 * @desc    Upload files
 * @access  Private
 */
router.post('/', protect, uploadFile('files', true), async (req, res) => {
  try {
    console.log('Files uploaded:', req.files);
    
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files were uploaded'
      });
    }
    
    // Process files and return their information
    const fileInfos = [];
    
    // Create File documents in database
    for (const file of req.files) {
      const relativeFilePath = path.relative(path.join(__dirname, '../../'), file.path);
      // Generate URL for client to access file
      const url = `/${relativeFilePath.replace(/\\/g, '/')}`;
      
      // Create new File document
      const fileDoc = await File.create({
        filename: file.filename,
        originalname: file.originalname,
        path: relativeFilePath,
        mimetype: file.mimetype,
        size: file.size,
        url: url,
        uploader: req.user._id
      });
      
      fileInfos.push({
        _id: fileDoc._id,
        originalname: file.originalname,
        filename: file.filename,
        path: file.path,
        size: file.size,
        mimetype: file.mimetype,
        url: url,
        apiUrl: fileDoc.getUrl()
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Files uploaded successfully',
      data: fileInfos
    });
  } catch (error) {
    console.error('Error in file upload route:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'An error occurred during file upload'
    });
  }
});

/**
 * @route   GET /api/uploads/test
 * @desc    Test upload configuration
 * @access  Private
 */
router.get('/test', protect, (req, res) => {
  try {
    const fs = require('fs');
    const uploadDir = path.join(__dirname, '../../uploads');
    
    // Ensure upload directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    // Test subdirectories
    const testDirs = ['images', 'documents', 'other'];
    const dirInfo = [];
    
    testDirs.forEach(dir => {
      const dirPath = path.join(uploadDir, dir);
      let exists = fs.existsSync(dirPath);
      let isWritable = false;
      
      if (!exists) {
        try {
          fs.mkdirSync(dirPath, { recursive: true });
          exists = fs.existsSync(dirPath);
        } catch (err) {
          console.error(`Error creating directory ${dir}:`, err);
        }
      }
      
      if (exists) {
        try {
          const testFile = path.join(dirPath, '.write-test');
          fs.writeFileSync(testFile, 'test');
          fs.unlinkSync(testFile);
          isWritable = true;
        } catch (err) {
          console.error(`Directory ${dir} is not writable:`, err);
        }
      }
      
      dirInfo.push({
        directory: dir,
        path: dirPath,
        exists,
        isWritable
      });
    });
    
    res.json({
      success: true,
      message: 'Upload configuration check complete',
      user: {
        id: req.user.id,
        role: req.user.role
      },
      baseUploadDir: {
        path: uploadDir,
        exists: fs.existsSync(uploadDir),
        isDirectory: fs.existsSync(uploadDir) ? fs.statSync(uploadDir).isDirectory() : false
      },
      directories: dirInfo
    });
  } catch (error) {
    console.error('Error in upload test:', error);
    res.status(500).json({
      success: false,
      message: 'Upload test failed',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/uploads/check-file
 * @desc    Check if a specific file exists and is accessible
 * @access  Private
 */
router.get('/check-file', protect, (req, res) => {
  try {
    const { filepath } = req.query;
    
    if (!filepath) {
      return res.status(400).json({
        success: false,
        message: 'No filepath provided'
      });
    }
    
    // Normalize the filepath to prevent directory traversal attacks
    const normalizedPath = path.normalize(filepath).replace(/^(\.\.(\/|\\|$))+/, '');
    const uploadDir = path.join(__dirname, '../../uploads');
    const fullPath = path.join(uploadDir, normalizedPath);
    
    console.log('File check request:', {
      requestedPath: filepath,
      normalizedPath,
      fullPath
    });
    
    // Check if file exists and is accessible
    if (fs.existsSync(fullPath)) {
      const stats = fs.statSync(fullPath);
      const isFile = stats.isFile();
      
      // Generate URLs to access this file
      const relativeFilePath = path.relative(path.join(__dirname, '../../'), fullPath);
      const directUrl = `/${relativeFilePath.replace(/\\/g, '/')}`;
      const apiUrl = `/api${directUrl}`;
      
      return res.json({
        success: true,
        message: isFile ? 'File found and accessible' : 'Path exists but is not a file',
        data: {
          filepath: normalizedPath,
          fullPath,
          isFile,
          fileSize: isFile ? stats.size : null,
          directUrl,
          apiUrl,
          accessUrls: {
            direct: directUrl,
            api: apiUrl,
            absoluteApi: `${process.env.CLIENT_URL || 'http://localhost:3000'}/api${directUrl}`,
          }
        }
      });
    } else {
      return res.status(404).json({
        success: false,
        message: 'File not found',
        data: {
          filepath: normalizedPath,
          fullPath
        }
      });
    }
  } catch (error) {
    console.error('Error checking file:', error);
    return res.status(500).json({
      success: false,
      message: 'Error checking file',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/uploads/file-test
 * @desc    Test if a file exists and return its URL
 * @access  Public
 */
router.get('/file-test', (req, res) => {
  try {
    const { filepath } = req.query;
    
    if (!filepath) {
      return res.status(400).json({
        success: false,
        message: 'No filepath provided'
      });
    }
    
    // Normalize the filepath to prevent directory traversal attacks
    const normalizedPath = path.normalize(filepath).replace(/^(\.\.(\/|\\|$))+/, '');
    const uploadDir = path.join(__dirname, '../../uploads');
    const fullPath = path.join(uploadDir, normalizedPath);
    
    console.log('File test request:', {
      requestedPath: filepath,
      normalizedPath,
      fullPath
    });
    
    // Check if file exists and is accessible
    if (fs.existsSync(fullPath)) {
      const stats = fs.statSync(fullPath);
      const isFile = stats.isFile();
      
      // Generate direct file URL
      const directUrl = `/uploads/${normalizedPath}`;
      
      return res.json({
        success: true,
        message: isFile ? 'File found and accessible' : 'Path exists but is not a file',
        data: {
          filepath: normalizedPath,
          fileSize: isFile ? stats.size : null,
          directUrl,
          fullUrl: `${req.protocol}://${req.get('host')}${directUrl}`
        }
      });
    } else {
      return res.status(404).json({
        success: false,
        message: 'File not found',
        data: {
          filepath: normalizedPath,
          fullPath
        }
      });
    }
  } catch (error) {
    console.error('Error testing file:', error);
    return res.status(500).json({
      success: false,
      message: 'Error testing file',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/uploads/files/:fileId
 * @desc    Get a file by its MongoDB ID
 * @access  Public
 */
router.get('/files/:fileId', async (req, res) => {
  try {
    const { fileId } = req.params;
    let objectId;
    
    try {
      objectId = new mongoose.Types.ObjectId(fileId);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: 'Invalid file ID format',
        error: error.message
      });
    }
    
    // Find the file in the database
    const file = await File.findById(objectId);
    
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }
    
    // Build the file path
    const filePath = path.join(__dirname, '../../uploads', file.path);
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      // Try alternate paths if the original path doesn't work
      const alternativePaths = [
        path.join(__dirname, '../../uploads/files', path.basename(file.path)),
        path.join(__dirname, '../../uploads/images', path.basename(file.path)),
        path.join(__dirname, '../../uploads/documents', path.basename(file.path)),
        path.join(__dirname, '../../uploads', path.basename(file.path))
      ];
      
      let fileFound = false;
      
      for (const altPath of alternativePaths) {
        if (fs.existsSync(altPath)) {
          // Update file path in database for future requests
          await File.findByIdAndUpdate(file._id, { path: path.relative(path.join(__dirname, '../../uploads'), altPath) });
          return res.sendFile(altPath);
        }
      }
      
      if (!fileFound) {
        return res.status(404).json({
          success: false,
          message: 'File not found on disk',
          requestedPath: file.path
        });
      }
    }
    
    // Send the file
    res.sendFile(filePath);
  } catch (error) {
    console.error('Error retrieving file:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve file',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/uploads/direct/:folder/:filename
 * @desc    Access a file directly by folder and filename
 * @access  Public
 */
router.get('/direct/:folder/:filename', (req, res) => {
  try {
    const { folder, filename } = req.params;
    console.log(`[Direct File Request] Folder: ${folder}, Filename: ${filename}`);
    
    if (!filename) {
      return res.status(400).json({
        success: false,
        message: 'No filename provided'
      });
    }
    
    // Sanitize inputs to prevent directory traversal
    const sanitizedFolder = folder.replace(/[\/\\]/g, '');
    const sanitizedFilename = filename.replace(/[\/\\]/g, '');
    
    // Construct server path
    const uploadsDir = path.join(__dirname, '../../uploads');
    let filePath;
    
    if (sanitizedFolder === 'any') {
      // Try all folders if 'any' is specified
      const folders = ['images', 'documents', 'other', ''];
      
      for (const folder of folders) {
        const testPath = path.join(uploadsDir, folder, sanitizedFilename);
        if (fs.existsSync(testPath)) {
          filePath = testPath;
          break;
        }
      }
    } else {
      // Check in the specified folder
      filePath = path.join(uploadsDir, sanitizedFolder, sanitizedFilename);
    }
    
    if (!filePath || !fs.existsSync(filePath)) {
      console.log(`[Direct File Request] File not found: ${filePath || 'unknown'}`);
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }
    
    console.log(`[Direct File Request] Serving file: ${filePath}`);
    
    // Set appropriate content type
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.jpg' || ext === '.jpeg') {
      res.set('Content-Type', 'image/jpeg');
    } else if (ext === '.png') {
      res.set('Content-Type', 'image/png');
    } else if (ext === '.pdf') {
      res.set('Content-Type', 'application/pdf');
    }
    
    // Set disposition header
    res.set('Content-Disposition', `inline; filename="${sanitizedFilename}"`);
    
    return res.sendFile(filePath);
    
  } catch (error) {
    console.error('[Direct File Request] Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error accessing file',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/uploads/file/:filename
 * @desc    Get a file directly by filename
 * @access  Public
 */
router.get('/file/:filename', (req, res) => {
  try {
    const { filename } = req.params;
    console.log(`[Direct File Access] Request for: ${filename}`);
    
    if (!filename) {
      return res.status(400).json({
        success: false,
        message: 'No filename provided'
      });
    }
    
    // Sanitize the filename to prevent directory traversal
    const sanitizedFilename = filename.replace(/[\/\\]/g, '');
    
    // Check all standard folders
    const uploadDir = path.join(__dirname, '../../uploads');
    const folders = ['images', 'documents', 'other', 'files', ''];
    let filePath = null;
    
    for (const folder of folders) {
      const testPath = path.join(uploadDir, folder, sanitizedFilename);
      if (fs.existsSync(testPath)) {
        filePath = testPath;
        console.log(`[Direct File Access] Found in ${folder}: ${filePath}`);
        break;
      }
    }
    
    if (!filePath || !fs.existsSync(filePath)) {
      console.log(`[Direct File Access] File not found: ${sanitizedFilename}`);
      return res.status(404).json({
        success: false,
        message: 'File not found',
        filename: sanitizedFilename
      });
    }
    
    // Get file extension for content type
    const ext = path.extname(filePath).toLowerCase();
    
    // Set content type based on extension
    if (ext === '.jpg' || ext === '.jpeg') {
      res.set('Content-Type', 'image/jpeg');
    } else if (ext === '.png') {
      res.set('Content-Type', 'image/png');
    } else if (ext === '.pdf') {
      res.set('Content-Type', 'application/pdf');
    } else if (ext === '.doc' || ext === '.docx') {
      res.set('Content-Type', 'application/msword');
    } else if (ext === '.txt') {
      res.set('Content-Type', 'text/plain');
    } else {
      res.set('Content-Type', 'application/octet-stream');
    }
    
    // Set headers for direct viewing
    res.set('Content-Disposition', `inline; filename="${sanitizedFilename}"`);
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Cache-Control', 'public, max-age=86400');
    
    // Send file directly
    console.log(`[Direct File Access] Serving: ${filePath}`);
    return res.sendFile(filePath);
    
  } catch (error) {
    console.error('[Direct File Access] Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router; 