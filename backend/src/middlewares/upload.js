const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Ensure all subdirectories exist
const subDirs = ['images', 'documents', 'other', 'files'];
subDirs.forEach(dir => {
  const dirPath = path.join(uploadDir, dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
});

// Function to determine the correct folder based on mimetype
const getUploadFolder = (mimetype) => {
  if (mimetype.startsWith('image/')) {
    return 'images';
  } else if (
    mimetype === 'application/pdf' || 
    mimetype.includes('word') || 
    mimetype.includes('document') || 
    mimetype.includes('text/')
  ) {
    return 'documents';
  } else {
    return 'files';  // Using 'files' as default instead of 'other'
  }
};

// Configure multer storage with consistent naming
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Get folder based on file type
    const folder = getUploadFolder(file.mimetype);
    const destPath = path.join(uploadDir, folder);
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(destPath)) {
      fs.mkdirSync(destPath, { recursive: true });
    }
    
    cb(null, destPath);
  },
  filename: (req, file, cb) => {
    // Generate consistent filename:
    // 1. Start with file type prefix (img, doc, file)
    // 2. Add timestamp
    // 3. Add random hex to prevent collisions
    // 4. Keep original extension
    
    // Get file type prefix
    const fileTypePrefix = file.mimetype.startsWith('image/') ? 'img-' : 
                           file.mimetype.includes('pdf') || file.mimetype.includes('doc') ? 'doc-' : 'file-';
    
    // Keep original extension or fallback to .bin
    const ext = path.extname(file.originalname) || '.bin';
    
    // Generate random hex (8 characters)
    const randomHex = crypto.randomBytes(4).toString('hex');
    
    // Create filename: prefix-timestamp-randomhex.ext
    const filename = `${fileTypePrefix}${Date.now()}-${randomHex}${ext}`;
    
    cb(null, filename);
  }
});

// File filter function
const fileFilter = (req, file, cb) => {
  // Accept common file types
  const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx|ppt|pptx|zip|rar|txt|rtf/;
  
  // Check file extension
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  
  // Check mime type - make this more lenient to support more file types
  const mimetype = file.mimetype ? true : false; // Accept any mimetype as long as it exists
  
  if (mimetype && extname) {
    return cb(null, true);
  } else if (!extname) {
    cb(new Error('Invalid file extension. Only common document and media files are allowed.'));
  } else {
    cb(new Error('Invalid file type.'));
  }
};

// Configure multer upload with higher limits
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB
    files: 10 // Maximum 10 files
  }
});

/**
 * Middleware for handling file uploads
 * @param {String} fieldName - Name of the form field
 * @param {Boolean} multiple - Whether to accept multiple files
 */
exports.uploadFile = (fieldName, multiple = false) => {
  if (multiple) {
    return upload.array(fieldName, 5); // Max 5 files
  }
  return upload.single(fieldName);
};

/**
 * Error handler for multer errors
 */
exports.handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum file size is 25MB.'
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  
  if (err) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  
  next();
}; 