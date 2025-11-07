const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Project description is required'],
      trim: true,
    },
    objectives: [{
      type: String,
      trim: true,
    }],
    requirements: [{
      type: String,
      trim: true,
    }],
    technologies: [{
      type: String,
      trim: true,
    }],
    maxGroups: {
      type: Number,
      default: 5,
    },
    maxStudentsPerGroup: {
      type: Number,
      default: 4,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    status: {
      type: String,
      enum: ['upcoming', 'active', 'completed', 'archived'],
      default: 'upcoming',
    },
    milestones: [
      {
        title: {
          type: String,
          required: true,
        },
        description: {
          type: String,
        },
        dueDate: {
          type: Date,
          required: true,
        },
        status: {
          type: String,
          enum: ['pending', 'in_progress', 'completed'],
          default: 'pending',
        },
      },
    ],
    coordinator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    guide: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    students: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    }],
    initialGroupMembers: [{
      type: String,
      trim: true,
    }],
    attachments: [{
      name: String,
      path: String,
      uploadDate: {
        type: Date,
        default: Date.now,
      },
    }],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for groups related to this project
ProjectSchema.virtual('groups', {
  ref: 'Group',
  localField: '_id',
  foreignField: 'project',
});

// Virtual for submissions related to this project
ProjectSchema.virtual('submissions', {
  ref: 'Submission',
  localField: '_id',
  foreignField: 'project',
});

// Create index for searching
ProjectSchema.index({ title: 'text', description: 'text', technologies: 'text' });

// Static method to find projects by technology
ProjectSchema.statics.findByTechnology = function(technology) {
  return this.find({ technologies: { $in: [technology] } });
};

// Static method to find projects by domain
ProjectSchema.statics.findByDomain = function(domain) {
  return this.find({ domain });
};

// Method to check if project is overdue
ProjectSchema.methods.isOverdue = function() {
  return this.endDate && new Date() > this.endDate;
};

// Method to calculate project completion percentage
ProjectSchema.methods.getCompletionPercentage = function() {
  if (!this.milestones || this.milestones.length === 0) return 0;
  
  const completedMilestones = this.milestones.filter(
    milestone => milestone.status === 'completed'
  ).length;
  
  return Math.round((completedMilestones / this.milestones.length) * 100);
};

const Project = mongoose.model('Project', ProjectSchema);

module.exports = Project; 