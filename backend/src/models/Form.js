const mongoose = require('mongoose');

const FormSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Form title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    type: {
      type: String,
      enum: ['student_application', 'other'],
      default: 'student_application',
    },
    studentYear: {
      type: String,
      enum: ['1', '2', '3', '4'],
    },
    fields: [{
      name: {
        type: String,
        required: true,
      },
      label: {
        type: String,
        required: true,
      },
      type: {
        type: String,
        enum: ['text', 'number', 'select', 'multiselect', 'textarea', 'array'],
        required: true,
      },
      required: {
        type: Boolean,
        default: false,
      },
      options: [{
        label: String,
        value: String,
      }],
      // For array fields (like team members), this defines the structure of each item
      arrayFields: [{
        name: {
          type: String,
          required: true,
        },
        label: {
          type: String,
          required: true,
        },
        type: {
          type: String,
          enum: ['text', 'number', 'select', 'email'],
          required: true,
        },
        required: {
          type: Boolean,
          default: false,
        }
      }]
    }],
    status: {
      type: String,
      enum: ['draft', 'active', 'closed'],
      default: 'draft',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    department: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for submissions related to this form
FormSchema.virtual('responses', {
  ref: 'FormResponse',
  localField: '_id',
  foreignField: 'form',
});

const Form = mongoose.model('Form', FormSchema);

module.exports = Form; 