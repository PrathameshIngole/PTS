const User = require('../models/User');
const { generateToken } = require('../config/jwt');

/**
 * Register a new user
 * @route POST /api/auth/register
 * @access Public
 */
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role, department, class: classYear, specialization } = req.body;
    
    console.log('Registration data received:', {
      name,
      email,
      role,
      department,
      class: classYear,
      specializationProvided: !!specialization
    });
    
    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }
    
    // Create user with appropriate defaults for class field
    const userData = {
      name,
      email,
      password,
      role: role || 'student',
      department,
    };
    
    // Add class field for students
    if (role === 'student') {
      if (!classYear && classYear !== 0) {
        return res.status(400).json({
          success: false,
          message: 'Class year is required for students'
        });
      }
      userData.class = Number(classYear);
    } else {
      // For non-students, set a default class to avoid validation errors
      userData.class = 1;
    }
    
    // Add specialization for guides
    if (role === 'guide' && specialization) {
      userData.specialization = specialization;
    }
    
    // Create user
    const user = await User.create(userData);
    
    // Generate token - use the imported function instead of model method
    const token = generateToken(user);
    
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        class: user.class,
        className: getClassNameFromNumber(user.class)
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }
    next(error);
  }
};

// Helper function to convert class number to readable name
const getClassNameFromNumber = (classNumber) => {
  const classNames = {
    1: 'First Year',
    2: 'Second Year',
    3: 'Third Year',
    4: 'Fourth Year'
  };
  return classNames[classNumber] || `Year ${classNumber}`;
};

/**
 * Login user
 * @route POST /api/auth/login
 * @access Public
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Generate JWT token
    const token = generateToken(user);

    res.status(200).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        class: user.class,
        className: getClassNameFromNumber(user.class),
        specialization: user.specialization,
        bio: user.bio
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current user details
 * @route GET /api/auth/me
 * @access Private
 */
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        specialization: user.specialization,
        bio: user.bio,
        avatar: user.avatar,
        phone: user.phone,
        notificationPreferences: user.notificationPreferences,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user details
 * @route PUT /api/auth/me
 * @access Private
 */
exports.updateMe = async (req, res, next) => {
  try {
    const { name, department, specialization, bio, phone, notificationPreferences } = req.body;

    // Build update object
    const updateData = {};
    if (name) updateData.name = name;
    if (department) updateData.department = department;
    if (specialization) updateData.specialization = specialization;
    if (bio) updateData.bio = bio;
    if (phone) updateData.phone = phone;
    if (notificationPreferences) updateData.notificationPreferences = notificationPreferences;

    // Update user
    const user = await User.findByIdAndUpdate(req.user.id, updateData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        specialization: user.specialization,
        bio: user.bio,
        avatar: user.avatar,
        phone: user.phone,
        notificationPreferences: user.notificationPreferences,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Change password
 * @route PUT /api/auth/change-password
 * @access Private
 */
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Get user with password
    const user = await User.findById(req.user.id).select('+password');

    // Check if current password is correct
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Register a new coordinator account (admin only)
 * @route POST /api/auth/register-coordinator
 * @access Private (Admin only)
 */
exports.registerCoordinator = async (req, res, next) => {
  try {
    // Check if the requesting user is an admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can create coordinator accounts',
      });
    }

    const { name, email, password, department } = req.body;

    // Check if email is already registered
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'Email is already registered',
      });
    }

    // Create new coordinator account
    const coordinator = await User.create({
      name,
      email,
      password,
      role: 'coordinator',
      department,
      // Class field is not required for coordinators due to model validation
    });

    res.status(201).json({
      success: true,
      message: 'Coordinator account created successfully',
      data: {
        id: coordinator._id,
        name: coordinator.name,
        email: coordinator.email,
        role: coordinator.role,
        department: coordinator.department
      }
    });
  } catch (error) {
    next(error);
  }
}; 