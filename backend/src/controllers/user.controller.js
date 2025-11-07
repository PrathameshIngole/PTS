const User = require('../models/User');
const Group = require('../models/Group');
const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');

/**
 * Get all users
 * @route GET /api/users
 * @access Private (All authenticated users)
 */
exports.getUsers = async (req, res, next) => {
  try {
    // Parse query parameters
    const role = req.query.role;
    const limit = parseInt(req.query.limit) || 100;
    const query = {};
    
    // Filter by role if provided
    if (role) {
      query.role = role;
    }

    // Apply security measures when non-admin users request data
    if (req.user.role !== 'admin' && req.user.role !== 'coordinator') {
      // Only allow certain fields to be returned for security
      const projection = 'name email department class specialization role';
      
      // Find users with limit
      const users = await User.find(query)
        .select(projection)
        .limit(limit)
        .sort({ name: 1 });

      return res.status(200).json({
        success: true,
        count: users.length,
        data: users,
      });
    }

    // For admin and coordinator users, return full user data
    const users = await User.find(query)
      .select('-password')
      .limit(limit)
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user by ID
 * @route GET /api/users/:id
 * @access Private
 */
exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // If user is a student, populate their group
    if (user.role === 'student') {
      await user.populate('group');
    }

    // If user is a guide, populate their assigned groups
    if (user.role === 'guide') {
      await user.populate('assignedGroups');
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user
 * @route PUT /api/users/:id
 * @access Private (Coordinator or Admin only)
 */
exports.updateUser = async (req, res, next) => {
  try {
    // Check if trying to update to coordinator role and has department
    if (req.body.role === 'coordinator' && req.body.department) {
      // Check if there's already a coordinator for this department
      const existingCoordinator = await User.findOne({
        role: 'coordinator',
        department: req.body.department,
        _id: { $ne: req.params.id } // Exclude the current user
      });
      
      if (existingCoordinator) {
        return res.status(400).json({
          success: false,
          message: `There is already a coordinator for the ${req.body.department} department.`
        });
      }
    }
    
    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete user
 * @route DELETE /api/users/:id
 * @access Private (Coordinator only)
 */
exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // If user is a student, remove from group
    if (user.role === 'student') {
      const group = await Group.findOne({ students: user._id });
      if (group) {
        await group.removeStudent(user._id);
      }
    }

    // If user is a guide, remove from groups
    if (user.role === 'guide') {
      const groups = await Group.find({ guide: user._id });
      if (groups.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete guide assigned to groups. Reassign groups first.',
        });
      }
    }

    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all guides
 * @route GET /api/users/guides
 * @access Private
 */
exports.getGuides = async (req, res, next) => {
  try {
    const guides = await User.find({ role: 'guide' })
      .select('-password')
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: guides.length,
      data: guides,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all students
 * @route GET /api/users/students
 * @access Private
 */
exports.getStudents = async (req, res, next) => {
  try {
    // Parse query parameters
    const grouped = req.query.grouped === 'true';
    const query = { role: 'student' };

    const students = await User.find(query)
      .select('-password')
      .sort({ name: 1 });

    // If grouped flag is true, separate students into grouped and ungrouped
    if (grouped) {
      const groups = await Group.find().select('students');
      const groupedStudentIds = new Set();
      
      groups.forEach(group => {
        group.students.forEach(studentId => {
          groupedStudentIds.add(studentId.toString());
        });
      });

      const groupedStudents = students.filter(student => 
        groupedStudentIds.has(student._id.toString())
      );
      
      const ungroupedStudents = students.filter(student => 
        !groupedStudentIds.has(student._id.toString())
      );

      return res.status(200).json({
        success: true,
        count: students.length,
        data: {
          all: students,
          grouped: groupedStudents,
          ungrouped: ungroupedStudents
        }
      });
    }

    res.status(200).json({
      success: true,
      count: students.length,
      data: students,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Search guides for autocomplete
 * @route GET /api/users/guides/search
 * @access Private
 */
exports.searchGuides = async (req, res, next) => {
  try {
    const { query } = req.query;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }
    
    // Search guides with name matching the query
    const guides = await User.find({
      role: 'guide',
      name: { $regex: query, $options: 'i' }
    })
    .select('_id name email department')
    .limit(10);
    
    res.status(200).json({
      success: true,
      data: guides
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Search students for autocomplete
 * @route GET /api/users/students/search
 * @access Private
 */
exports.searchStudents = async (req, res, next) => {
  try {
    const { query } = req.query;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }
    
    // Search students with name or email matching the query
    const students = await User.find({
      role: 'student',
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } }
      ]
    })
    .select('_id name email department')
    .limit(10);
    
    res.status(200).json({
      success: true,
      data: students
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Search coordinators for autocomplete
 * @route GET /api/users/coordinators/search
 * @access Private
 */
exports.searchCoordinators = async (req, res, next) => {
  try {
    const { query } = req.query;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }
    
    // Search coordinators with name or email matching the query
    const coordinators = await User.find({
      role: 'coordinator',
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } }
      ]
    })
    .select('_id name email department')
    .limit(10);
    
    res.status(200).json({
      success: true,
      data: coordinators
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all departments
 * @route   GET /api/users/departments
 * @access  Private (All authenticated users)
 */
exports.getDepartments = async (req, res, next) => {
  try {
    // Get all unique department values from the users collection
    const departments = await User.distinct('department');
    
    // Filter out null, undefined, or empty values
    const validDepartments = departments.filter(
      department => department && department.trim() !== ''
    );
    
    res.status(200).json({
      success: true,
      count: validDepartments.length,
      data: validDepartments
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get guide specializations 
 * @route GET /api/users/guides/specializations
 * @access Private
 */
exports.getGuideSpecializations = async (req, res, next) => {
  try {
    const guides = await User.find({ role: 'guide' })
      .select('name email specialization department')
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      data: guides
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update guide specializations
 * @route PUT /api/users/:id/specialization
 * @access Private (Admin/Coordinator only)
 */
exports.updateGuideSpecialization = async (req, res, next) => {
  try {
    const { specialization } = req.body;
    
    if (!specialization) {
      return res.status(400).json({
        success: false,
        message: 'Specialization is required'
      });
    }
    
    // Find the user
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false, 
        message: 'User not found'
      });
    }
    
    // Check if the user is a guide
    if (user.role !== 'guide') {
      return res.status(400).json({
        success: false,
        message: 'User is not a guide'
      });
    }
    
    // Update specialization
    user.specialization = Array.isArray(specialization) ? 
      specialization : 
      specialization.split(',').map(s => s.trim());
    
    await user.save();
    
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all available departments 
 * @route GET /api/users/departments
 * @access Private
 */
exports.getAllDepartments = async (req, res, next) => {
  try {
    // Get all unique departments from users
    const existingDepartments = await User.distinct('department');
    
    // Define standard departments to always include
    const standardDepartments = [
      'Computer Science', 
      'Information Technology', 
      'Electronics and Telecommunication',
      'Mechanical',
      'Civil',
      'Other'
    ];
    
    // Combine existing and standard departments, removing duplicates
    const allDepartments = [...new Set([...existingDepartments, ...standardDepartments])].filter(
      dept => dept && dept.trim() !== ''
    ).sort();
    
    console.log('Available departments:', allDepartments);
    
    res.status(200).json({
      success: true,
      data: allDepartments
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Add new department
 * @route POST /api/users/departments
 * @access Private (Admin only)
 */
exports.addDepartment = async (req, res, next) => {
  try {
    const { department } = req.body;
    
    if (!department) {
      return res.status(400).json({
        success: false,
        message: 'Department name is required'
      });
    }
    
    // Create a test user with this department to add it to the database
    // This is just a placeholder - in a real system you'd have a departments collection
    const testUser = await User.create({
      name: `Test ${department}`,
      email: `test_${department.toLowerCase().replace(/\s+/g, '_')}@example.com`,
      password: 'password123',
      role: 'student',
      department: department,
      class: 1
    });
    
    // Return all departments after adding
    const departments = await User.distinct('department');
    
    res.status(201).json({
      success: true,
      message: `Department '${department}' added`,
      data: departments
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update guide specializations for specific guides
 * @route PUT /api/users/guides/bulk-update-specializations
 * @access Private (Admin/Coordinator only)
 */
exports.bulkUpdateGuideSpecializations = async (req, res, next) => {
  try {
    const { guides } = req.body;
    
    if (!guides || !Array.isArray(guides)) {
      return res.status(400).json({
        success: false,
        message: 'Guides array is required'
      });
    }
    
    console.log('Received guide data for update:', JSON.stringify(guides));
    
    const results = {
      success: [],
      failed: []
    };
    
    for (const guideData of guides) {
      try {
        // Find guide by email
        const guide = await User.findOne({ 
          email: guideData.email,
          role: 'guide'
        });
        
        if (!guide) {
          console.log(`Guide not found: ${guideData.email}`);
          results.failed.push({
            email: guideData.email,
            reason: 'Guide not found'
          });
          continue;
        }
        
        // Update specialization
        guide.specialization = guideData.specialization;
        
        // No need to save immediately to check for validation errors
        
        if (guide.validateSync()) {
          // Ensure class field exists
          if (!guide.class) {
            console.log(`Setting default class for guide: ${guide.name}`);
            guide.class = 1; // Set a default class if it doesn't exist
          }
        }
        
        await guide.save();
        
        console.log(`Successfully updated guide: ${guide.name} with specializations: ${guide.specialization.join(', ')}`);
        
        results.success.push({
          name: guide.name,
          email: guideData.email,
          specialization: guideData.specialization
        });
      } catch (error) {
        console.error(`Error updating guide ${guideData.email}:`, error.message);
        results.failed.push({
          email: guideData.email,
          reason: error.message
        });
      }
    }
    
    console.log(`Guide specialization update results: ${results.success.length} successful, ${results.failed.length} failed`);
    
    res.status(200).json({
      success: true,
      message: `Updated ${results.success.length} guides, failed ${results.failed.length}`,
      data: results
    });
  } catch (error) {
    console.error('Error in bulk update guide specializations:', error);
    next(error);
  }
};

/**
 * Direct update of guide specializations (for fixing data)
 * @route PUT /api/users/guides/fix-specializations
 * @access Private (Admin/Coordinator only)
 */
exports.fixGuideSpecializations = async (req, res, next) => {
  try {
    const results = {
      success: [],
      failed: []
    };
    
    // Hard-coded specializations for guides based on their emails
    const specializations = [
      { 
        email: 'santosh@gmail.com', 
        specialization: ['Database Management', 'Backend Development', 'Information Systems'] 
      },
      { 
        email: 'shrinika@gmail.com', 
        specialization: ['Web Development', 'Cloud Computing', 'DevOps'] 
      },
      { 
        email: 'swati@gmail.com', 
        specialization: ['Machine Learning', 'Data Science', 'IoT'] 
      }
    ];
    
    console.log('Attempting to fix guide specializations directly using MongoDB update');
    
    // Get MongoDB connection from mongoose
    const db = mongoose.connection;
    
    for (const spec of specializations) {
      try {
        // Use direct MongoDB update to bypass mongoose validation
        const result = await db.collection('users').updateOne(
          { email: spec.email, role: 'guide' },
          { $set: { specialization: spec.specialization } }
        );
        
        if (result.matchedCount > 0) {
          console.log(`Successfully updated specialization for ${spec.email} (bypass validation)`);
          results.success.push({ email: spec.email, specialization: spec.specialization });
        } else {
          console.log(`No guide found with email ${spec.email}`);
          results.failed.push({ email: spec.email, reason: 'Guide not found' });
        }
      } catch (error) {
        console.error(`Error updating ${spec.email}:`, error.message);
        results.failed.push({ email: spec.email, reason: error.message });
      }
    }
    
    res.status(200).json({
      success: true,
      message: `Updated ${results.success.length} guides, failed ${results.failed.length}`,
      data: results
    });
  } catch (error) {
    console.error('Error fixing guide specializations:', error);
    next(error);
  }
};

/**
 * Search users by name
 * @route GET /api/users/search
 * @access Private
 */
exports.searchUsers = async (req, res, next) => {
  try {
    const { query } = req.query;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Query parameter is required'
      });
    }
    
    // Search users with name matching the query or by MongoDB ID
    let users = [];
    
    // First check if the query is a valid MongoDB ID
    if (/^[0-9a-fA-F]{24}$/.test(query)) {
      try {
        const user = await User.findById(query)
          .select('_id name email department class specialization role')
          .lean();
        
        if (user) {
          users = [user];
        }
      } catch (err) {
        console.log('ID lookup failed, trying name search instead');
      }
    }
    
    // If no user found by ID or ID lookup failed, search by name or email
    if (users.length === 0) {
      users = await User.find({
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { email: { $regex: query, $options: 'i' } }
        ]
      })
      .select('_id name email department class specialization role')
      .limit(10)
      .lean();
    }
    
    // Format user data and enhance class information
    const enhancedUsers = users.map(user => {
      // Ensure class is properly formatted
      let className = 'Unknown';
      
      if (typeof user.class === 'number') {
        const classNames = {
          1: 'First Year',
          2: 'Second Year',
          3: 'Third Year',
          4: 'Fourth Year'
        };
        className = classNames[user.class] || `Year ${user.class}`;
      } else if (typeof user.class === 'string' && user.class.trim() !== '') {
        className = user.class;
      }
      
      return {
        ...user,
        className
      };
    });
    
    res.status(200).json({
      success: true,
      count: enhancedUsers.length,
      data: enhancedUsers
    });
  } catch (error) {
    console.error('Error searching users:', error);
    next(error);
  }
}; 