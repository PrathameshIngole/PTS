const User = require('../models/User');
const Group = require('../models/Group');
const Project = require('../models/Project');

/**
 * Get user profile
 * @route GET /api/profile
 * @access Private
 */
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate({
        path: 'assignedGroups',
        populate: [
          { path: 'project', select: 'title description status' },
          { path: 'students', select: 'name email' },
          { path: 'guide', select: 'name email' }
        ]
      });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get additional data based on user role
    let additionalData = {};

    if (user.role === 'student') {
      // Get student's group and project
      const group = await Group.findOne({ students: user._id })
        .populate('project', 'title description status')
        .populate('guide', 'name email')
        .populate('students', 'name email');

      additionalData.group = group;
    } else if (user.role === 'guide') {
      // Get guide's groups and projects
      const groups = await Group.find({ guide: user._id })
        .populate('project', 'title description status')
        .populate('students', 'name email');

      additionalData.groups = groups;
      additionalData.totalStudents = groups.reduce((acc, group) => acc + group.students.length, 0);
    } else if (user.role === 'coordinator') {
      // Get coordinator's department stats
      const totalProjects = await Project.countDocuments({ coordinator: user._id });
      const totalGroups = await Group.countDocuments();
      const totalStudents = await User.countDocuments({ role: 'student' });
      const totalGuides = await User.countDocuments({ role: 'guide' });

      additionalData.stats = {
        totalProjects,
        totalGroups,
        totalStudents,
        totalGuides
      };
    }

    res.status(200).json({
      success: true,
      data: {
        user,
        ...additionalData
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user profile
 * @route PUT /api/profile
 * @access Private
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, email, department, specialization, bio, phone, notificationPreferences } = req.body;

    // Build update object
    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (department) updateData.department = department;
    if (specialization) updateData.specialization = specialization;
    if (bio) updateData.bio = bio;
    if (phone) updateData.phone = phone;
    if (notificationPreferences) updateData.notificationPreferences = notificationPreferences;

    // Update user
    const user = await User.findByIdAndUpdate(
      req.user.id,
      updateData,
      {
        new: true,
        runValidators: true
      }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });
  } catch (error) {
    next(error);
  }
}; 