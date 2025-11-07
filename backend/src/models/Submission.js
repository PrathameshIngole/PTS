const mongoose = require('mongoose');

const SubmissionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Submission title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project is required'],
    },
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: [true, 'Group is required'],
    },
    milestone: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project.milestones',
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Submitter information is required'],
    },
    submissionDate: {
      type: Date,
      default: Date.now,
    },
    deadline: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['pending', 'submitted', 'approved', 'changes_requested', 'resubmitted', 'guide_pending', 'guide_approved', 'guide_rejected'],
      default: 'pending',
    },
    requireGuideVerification: {
      type: Boolean,
      default: false
    },
    guideVerification: {
      status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
      },
      verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      verifiedAt: {
        type: Date
      },
      feedback: {
        type: String,
        trim: true
      }
    },
    coordinatorVerification: {
      status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
      },
      verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      verifiedAt: {
        type: Date
      },
      feedback: {
        type: String,
        trim: true
      },
      attachments: [
        {
          originalname: String,
          filename: String,
          path: String,
          size: Number,
          url: String,
          mimetype: String,
          uploadDate: {
            type: Date,
            default: Date.now
          }
        }
      ]
    },
    feedback: {
      content: {
        type: String,
        default: '',
      },
      providedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      dateProvided: {
        type: Date,
      },
      attachments: [
        {
          originalname: String,
          filename: String,
          path: String,
          size: Number,
          url: String,
          mimetype: String,
          uploadDate: {
            type: Date,
            default: Date.now
          }
        }
      ]
    },
    attachments: [
      {
        name: String,
        path: String,
        fileType: String,
        uploadDate: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    studentResponse: {
      text: {
        type: String,
        trim: true
      },
      attachments: [
        {
          originalname: String,
          filename: String,
          path: String,
          size: Number,
          url: String,
          mimetype: String,
          uploadDate: {
            type: Date,
            default: Date.now
          }
        }
      ],
      submittedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      submittedAt: {
        type: Date,
        default: Date.now
      }
    },
    revision: {
      isRevision: {
        type: Boolean,
        default: false,
      },
      originalSubmission: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Submission',
      },
      revisionNumber: {
        type: Number,
        default: 0,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Index for searching
SubmissionSchema.index({ title: 'text', description: 'text' });

// Method to add feedback to the submission
SubmissionSchema.methods.addFeedback = function (content, userId) {
  this.feedback = {
    content,
    providedBy: userId,
    dateProvided: Date.now(),
  };
  return this.save();
};

// Method to check if the submission is approved
SubmissionSchema.methods.isApproved = function () {
  return this.status === 'approved';
};

// Method to check if changes are requested
SubmissionSchema.methods.changesRequested = function () {
  return this.status === 'changes_requested';
};

// Method to approve submission
SubmissionSchema.methods.approve = function(reviewerId, feedback = '') {
  this.status = 'approved';
  this.feedback = feedback;
  this.reviewedBy = reviewerId;
  this.reviewedAt = new Date();
  return this.save();
};

// Method to request changes
SubmissionSchema.methods.requestChanges = function(reviewerId, feedback) {
  this.status = 'changes_requested';
  this.feedback = feedback;
  this.reviewedBy = reviewerId;
  this.reviewedAt = new Date();
  return this.save();
};

// Method for guide to verify submission
SubmissionSchema.methods.verifyByGuide = function(guideId, status, feedback = '') {
  this.guideVerification = {
    status: status,
    verifiedBy: guideId,
    verifiedAt: new Date(),
    feedback: feedback
  };
  
  // Update the main status based on guide verification
  if (status === 'approved') {
    this.status = 'guide_approved';
  } else if (status === 'rejected') {
    this.status = 'guide_rejected';
  }
  
  return this.save();
};

// Method to submit a new version
SubmissionSchema.methods.submitNewVersion = function(files, description) {
  // Save the current version to previous versions
  this.previousVersions.push({
    version: this.version,
    files: this.files,
    description: this.description,
    submittedAt: this.updatedAt,
  });
  
  // Update with new version
  this.version += 1;
  this.files = files;
  this.description = description;
  this.status = 'pending';
  this.feedback = '';
  this.reviewedBy = null;
  this.reviewedAt = null;
  
  return this.save();
};

// Static method to get submissions by project
SubmissionSchema.statics.getByProject = function(projectId) {
  return this.find({ project: projectId })
    .sort({ createdAt: -1 })
    .populate('submittedBy', 'name')
    .populate('reviewedBy', 'name');
};

// Static method to get submissions by group
SubmissionSchema.statics.getByGroup = function(groupId) {
  return this.find({ group: groupId })
    .sort({ createdAt: -1 })
    .populate('submittedBy', 'name')
    .populate('reviewedBy', 'name');
};

// Static method to get submissions by milestone
SubmissionSchema.statics.getByMilestone = function(milestoneId) {
  return this.find({ milestone: milestoneId })
    .sort({ createdAt: -1 })
    .populate('submittedBy', 'name')
    .populate('reviewedBy', 'name');
};

// Static method to get submissions requiring guide verification
SubmissionSchema.statics.getRequiringGuideVerification = function(guideId) {
  return this.find({ 
    requireGuideVerification: true,
    'guideVerification.status': 'pending',
    'group.guide': guideId
  })
  .populate('group', 'name')
  .populate('project', 'title')
  .populate('submittedBy', 'name');
};

// Check if submission is overdue
SubmissionSchema.pre('save', function(next) {
  if (this.dueDate && new Date() > this.dueDate) {
    this.isLate = true;
  }
  next();
});

const Submission = mongoose.model('Submission', SubmissionSchema);

module.exports = Submission; 