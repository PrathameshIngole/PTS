const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please add a valid email',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please add a password'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['student', 'guide', 'coordinator', 'admin'],
      default: 'student',
    },
    department: {
      type: String,
      required: [true, 'Please add a department'],
    },
    class: {
      type: Number,
      required: function() { 
        return this.role === 'student'; 
      },
      min: 1,
      max: 4,
      validate: {
        validator: Number.isInteger,
        message: 'Class must be a whole number between 1 and 4'
      }
    },
    specialization: {
      type: [String],
      default: []
    },
    bio: {
      type: String,
      trim: true,
    },
    avatar: {
      type: String,
      default: 'default-avatar.png',
    },
    phone: {
      type: String,
      trim: true,
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
    notificationPreferences: {
      email: { type: Boolean, default: true },
      inApp: { type: Boolean, default: true },
      groupUpdates: { type: Boolean, default: true },
      submissionUpdates: { type: Boolean, default: true },
      forumReplies: { type: Boolean, default: true }
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual field for group (if student)
UserSchema.virtual('group', {
  ref: 'Group',
  localField: '_id',
  foreignField: 'students',
  justOne: true,
});

// Virtual for assigned groups (if guide)
UserSchema.virtual('assignedGroups', {
  ref: 'Group',
  localField: '_id',
  foreignField: 'guide',
});

// Hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare entered password with hashed password
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate signed JWT token
UserSchema.methods.getSignedJwtToken = function() {
  return jwt.sign(
    { id: this._id, name: this.name, email: this.email, role: this.role }, 
    process.env.JWT_SECRET || 'your_jwt_secret_key',
    { expiresIn: process.env.JWT_EXPIRE || '30d' }
  );
};

// Generate method to check if user is a guide
UserSchema.methods.isGuide = function () {
  return this.role === 'guide';
};

// Generate method to check if user is a student
UserSchema.methods.isStudent = function () {
  return this.role === 'student';
};

// Generate method to check if user is a coordinator
UserSchema.methods.isCoordinator = function () {
  return this.role === 'coordinator';
};

// Generate method to check if user is an admin
UserSchema.methods.isAdmin = function () {
  return this.role === 'admin';
};

const User = mongoose.model('User', UserSchema);

module.exports = User; 