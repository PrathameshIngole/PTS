const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
    },
    originalname: {
      type: String,
      required: true,
    },
    path: {
      type: String,
      required: true,
    },
    mimetype: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    url: {
      type: String,
    },
    uploader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    uploadDate: {
      type: Date,
      default: Date.now,
    },
    metadata: {
      type: Object,
      default: {},
    },
    isPublic: {
      type: Boolean,
      default: true,
    }
  }, 
  { timestamps: true }
);

// Create a URL for file access
fileSchema.methods.getUrl = function() {
  return `/api/uploads/files/${this._id}`;
};

const File = mongoose.model('File', fileSchema);

module.exports = File; 