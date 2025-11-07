const mongoose = require('mongoose');

const FormResponseSchema = new mongoose.Schema(
  {
    form: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Form',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    responses: [{
      fieldName: {
        type: String,
        required: true,
      },
      value: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
      },
    }],
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    studentName: {
      type: String,
      required: true,
    },
    studentYear: {
      type: String,
      enum: ['1', '2', '3', '4'],
    },
    preferredDomain: {
      type: String,
      required: true,
    },
    projectName: {
      type: String,
      required: true,
    },
    groupAssigned: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      default: null
    },
    guideAssigned: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    projectAssigned: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
    },
    isGroupLeader: {
      type: Boolean,
      default: false,
    },
    submittedByLeader: {
      type: Boolean,
      default: false,
    },
    leaderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    groupResponseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FormResponse',
      description: 'Reference to the group leader\'s submission'
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Index for quick form lookups
FormResponseSchema.index({ form: 1, student: 1 }, { unique: true });

const FormResponse = mongoose.model('FormResponse', FormResponseSchema);

module.exports = FormResponse; 