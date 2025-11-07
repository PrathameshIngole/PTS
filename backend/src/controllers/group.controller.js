const Group = require('../models/Group');
const Project = require('../models/Project');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Submission = require('../models/Submission');
const mongoose = require('mongoose');

/**
 * Get all groups
 * @route GET /api/groups
 * @access Private
 */
exports.getGroups = async (req, res, next) => {
  try {
    // Parse query parameters
    const projectId = req.query.project;
    const status = req.query.status;
    const guideId = req.query.guide;
    const query = {};
    
    // Filter by project if provided
    if (projectId) {
      query.project = projectId;
    }
    
    // Filter by status if provided
    if (status) {
      query.status = status;
    }
    
    // Filter by guide if provided
    if (guideId) {
      query.guide = guideId;
    }
    
    // If user is a student, only show their group
    if (req.user.role === 'student') {
      const studentGroups = await Group.find({ students: req.user.id })
        .populate('project', 'title status')
        .populate('guide', 'name email')
        .populate('students', 'name email')
        .populate('performance');
      
      return res.status(200).json({
        success: true,
        count: studentGroups.length,
        data: studentGroups,
      });
    }
    
    // If user is a guide, only show groups they are guiding
    if (req.user.role === 'guide') {
      query.guide = req.user.id;
    }

    // Find groups with appropriate population
    const groups = await Group.find(query)
      .populate('project', 'title status')
      .populate('guide', 'name email')
      .populate('students', 'name email')
      .populate('performance')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: groups.length,
      data: groups,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get group by ID
 * @route GET /api/groups/:id
 * @access Private
 */
exports.getGroupById = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('project', 'title description status milestones')
      .populate('guide', 'name email department specialization')
      .populate('students', 'name email')
      .populate('performance');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found',
      });
    }

    // Check if user has access to this group
    const isCoordinator = req.user.role === 'coordinator';
    const isGuide = group.guide._id.toString() === req.user.id;
    const isStudent = group.students.some(student => student._id.toString() === req.user.id);

    if (!isCoordinator && !isGuide && !isStudent) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this group',
      });
    }

    // Filter out sensitive information based on role
    const groupData = group.toObject();
    
    // Students can only see their own group's progress
    if (req.user.role === 'student' && !isStudent) {
      delete groupData.performance;
    }
    
    // Guides can only see progress of their assigned groups
    if (req.user.role === 'guide' && !isGuide) {
      delete groupData.performance;
    }

    res.status(200).json({
      success: true,
      data: groupData,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create group
 * @route POST /api/groups
 * @access Private (Coordinator or Guide)
 */
exports.createGroup = async (req, res, next) => {
  try {
    const { name, project, guide, students, description } = req.body;

    // Check if project exists
    const projectExists = await Project.findById(project);
    if (!projectExists) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Check if guide exists and is a guide
    const guideUser = await User.findById(guide);
    if (!guideUser || guideUser.role !== 'guide') {
      return res.status(400).json({
        success: false,
        message: 'Invalid guide',
      });
    }

    // Check if students exist and are students
    if (students && students.length > 0) {
      console.log('==== GROUP CREATION VALIDATION ====');
      console.log('Creating group:', name);
      console.log('Project:', projectExists.title);
      console.log('Student IDs:', JSON.stringify(students));
      
      const studentUsers = await User.find({ _id: { $in: students } });
      if (studentUsers.length !== students.length) {
        console.log('Some students not found');
        return res.status(400).json({
          success: false,
          message: 'One or more students not found',
        });
      }

      const nonStudents = studentUsers.filter(user => user.role !== 'student');
      if (nonStudents.length > 0) {
        console.log('Some users are not students:', nonStudents.map(u => u.name));
        return res.status(400).json({
          success: false,
          message: 'One or more users are not students',
        });
      }

      // Check if students are already in any other groups
      console.log('Checking for student assignment conflicts...');
      const assignmentResult = await Group.checkStudentAssignments(students);
      const { hasConflicts, conflictDetails } = assignmentResult;
      
      console.log('Student conflict check:', hasConflicts ? 'CONFLICTS FOUND' : 'NO CONFLICTS');
      
      if (hasConflicts) {
        console.log('Students already assigned to other groups:', 
          conflictDetails.map(s => s.name));
        return res.status(400).json({
          success: false,
          message: 'One or more students are already assigned to other groups',
          details: conflictDetails
        });
      }

      // Check if all students are from the same department and class
      console.log('Checking student compatibility...');
      const validationResult = await Group.validateStudentCompatibility(students);
      const { isValid, referenceStudent, incompatibleStudents } = validationResult;
      
      console.log('Student compatibility check:', isValid ? 'PASSED' : 'FAILED');
      
      if (!isValid) {
        console.log('Incompatible students:', 
          incompatibleStudents.map(s => `${s.name} (${s.department}, ${s.class})`));
        return res.status(400).json({
          success: false,
          message: 'All students in a group must be from the same department and class',
          referenceStudent,
          incompatibleStudents
        });
      }
    }

    // Create group
    const group = await Group.create({
      name,
      project,
      guide,
      students: students || [],
      description,
    });

    // Populate group details
    await group.populate([
      { path: 'project', select: 'title' },
      { path: 'guide', select: 'name email' },
      { path: 'students', select: 'name email' },
    ]);

    // Notify guide
    await Notification.createNotification({
      recipient: guide,
      sender: req.user.id,
      type: 'group_created',
      title: 'New Group Assigned',
      message: `You have been assigned as guide for the group "${name}"`,
      link: `/groups/${group._id}`,
      relatedResource: {
        type: 'group',
        id: group._id,
      },
    });

    // Notify students
    if (students && students.length > 0) {
      await Notification.notifyMany(
        students,
        {
          sender: req.user.id,
          type: 'group_joined',
          title: 'Added to Group',
          message: `You have been added to the group "${name}"`,
          link: `/groups/${group._id}`,
          relatedResource: {
            type: 'group',
            id: group._id,
          },
        }
      );
    }

    res.status(201).json({
      success: true,
      message: 'Group created successfully',
      data: group,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update group
 * @route PUT /api/groups/:id
 * @access Private (Coordinator or Group Guide)
 */
exports.updateGroup = async (req, res, next) => {
  try {
    const { name, guide, description, status, performance } = req.body;

    // Find group
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found',
      });
    }

    // Check if user has permission
    const isCoordinator = req.user.role === 'coordinator';
    const isGroupGuide = group.guide.toString() === req.user.id;

    if (!isCoordinator && !isGroupGuide) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this group',
      });
    }

    // Build update object
    const updateData = {};
    if (name) updateData.name = name;
    if (description) updateData.description = description;
    if (performance) updateData.performance = performance;
    
    // Only coordinator can change guide or status
    if (isCoordinator) {
      if (guide) {
        // Check if guide exists and is a guide
        const guideUser = await User.findById(guide);
        if (!guideUser || guideUser.role !== 'guide') {
          return res.status(400).json({
            success: false,
            message: 'Invalid guide',
          });
        }
        updateData.guide = guide;
      }
      
      if (status) updateData.status = status;
    }

    // Update group
    const updatedGroup = await Group.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    )
      .populate('project', 'title')
      .populate('guide', 'name email')
      .populate('students', 'name email');

    res.status(200).json({
      success: true,
      message: 'Group updated successfully',
      data: updatedGroup,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete group
 * @route DELETE /api/groups/:id
 * @access Private (Coordinator only)
 */
exports.deleteGroup = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found',
      });
    }

    await group.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Group deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Add student to group
 * @route POST /api/groups/:id/students
 * @access Private (Coordinator or Group Guide)
 */
exports.addStudent = async (req, res, next) => {
  try {
    const { studentId } = req.body;
    console.log('==== ADDING STUDENT TO GROUP ====');
    console.log('Group ID:', req.params.id);
    console.log('Student ID:', studentId);

    // Find group
    const group = await Group.findById(req.params.id)
      .populate('project', 'title')
      .populate('students', 'name email department class');

    if (!group) {
      console.log('Group not found');
      return res.status(404).json({
        success: false,
        message: 'Group not found',
      });
    }
    
    console.log('Group:', group.name);
    console.log('Project:', group.project.title);
    console.log('Current students:', group.students.map(s => s.name));

    // Check if user has permission
    const isCoordinator = req.user.role === 'coordinator';
    const isGroupGuide = group.guide.toString() === req.user.id;

    if (!isCoordinator && !isGroupGuide) {
      console.log('Permission denied - user is not coordinator or group guide');
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this group',
      });
    }

    // Check if student exists and is a student
    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      console.log('Invalid student:', student ? `${student.name} (${student.role})` : 'Not found');
      return res.status(400).json({
        success: false,
        message: 'Invalid student',
      });
    }
    
    console.log('Student to add:', student.name);
    console.log('Department:', student.department);
    console.log('Class:', student.class);

    // Check if student is already in any group
    console.log('Checking for student assignment conflicts...');
    const { hasConflicts, conflictDetails } = await Group.checkStudentAssignments([studentId]);
    
    console.log('Student conflict check:', hasConflicts ? 'CONFLICTS FOUND' : 'NO CONFLICTS');
    
    if (hasConflicts) {
      console.log('Student is already assigned to another group:', 
        JSON.stringify(conflictDetails));
      return res.status(400).json({
        success: false,
        message: 'Student is already assigned to another group',
        details: conflictDetails
      });
    }

    // If group already has students, check if the new student is compatible
    if (group.students.length > 0) {
      console.log('Checking student compatibility with existing group members...');
      // Include both existing students and the new student in validation
      const allStudentIds = [...group.students.map(id => id.toString()), studentId];
      
      const validationResult = await Group.validateStudentCompatibility(allStudentIds);
      const { isValid, referenceStudent, incompatibleStudents } = validationResult;
      
      console.log('Student compatibility check:', isValid ? 'PASSED' : 'FAILED');
      
      if (!isValid) {
        console.log('Incompatible student - cannot add to group');
        console.log('Reference student:', referenceStudent);
        console.log('Incompatible students:', incompatibleStudents);
        
        return res.status(400).json({
          success: false,
          message: 'All students in a group must be from the same department and class',
          referenceStudent,
          incompatibleStudents
        });
      }
    }

    // Add student to group
    group.students.push(studentId);
    await group.save();
    
    console.log('Student added successfully to group');

    // Populate the updated group
    await group.populate([
      { path: 'project', select: 'title' },
      { path: 'guide', select: 'name email' },
      { path: 'students', select: 'name email' },
    ]);

    // Notify student
    await Notification.createNotification({
      recipient: studentId,
      sender: req.user.id,
      type: 'group_joined',
      title: 'Added to Group',
      message: `You have been added to the group "${group.name}"`,
      link: `/groups/${group._id}`,
      relatedResource: {
        type: 'group',
        id: group._id,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Student added to group successfully',
      data: group,
    });
  } catch (error) {
    console.error('Error adding student to group:', error);
    next(error);
  }
};

/**
 * Remove student from group
 * @route DELETE /api/groups/:id/students/:studentId
 * @access Private (Coordinator or Group Guide)
 */
exports.removeStudent = async (req, res, next) => {
  try {
    // Find group
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found',
      });
    }

    // Check if user has permission
    const isCoordinator = req.user.role === 'coordinator';
    const isGroupGuide = group.guide.toString() === req.user.id;

    if (!isCoordinator && !isGroupGuide) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this group',
      });
    }

    // Remove student from group
    await group.removeStudent(req.params.studentId);

    // Populate group details
    await group.populate([
      { path: 'project', select: 'title' },
      { path: 'guide', select: 'name email' },
      { path: 'students', select: 'name email' },
    ]);

    res.status(200).json({
      success: true,
      message: 'Student removed from group successfully',
      data: group,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get group progress data
 * @route GET /api/groups/:id/progress
 * @access Private
 */
exports.getGroupProgress = async (req, res, next) => {
  try {
    const groupId = req.params.id;

    // Find the group and populate necessary fields
    const group = await Group.findById(groupId)
      .populate('project', 'title description milestones')
      .populate('guide', 'name email')
      .populate('students', 'name email')
      .populate('performance');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found',
      });
    }

    // Check if user has access to this group's progress
    const isCoordinator = req.user.role === 'coordinator';
    const isGuide = group.guide._id.toString() === req.user.id;
    const isStudent = group.students.some(student => student._id.toString() === req.user.id);

    if (!isCoordinator && !isGuide && !isStudent) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this group\'s progress',
      });
    }

    // Get all submissions for this group
    const submissions = await Submission.find({ group: groupId })
      .sort({ createdAt: -1 })
      .populate('submittedBy', 'name email');

    // Calculate submission status counts
    const submissionStatus = {
      pending: submissions.filter(s => s.status === 'pending').length,
      approved: submissions.filter(s => s.status === 'approved').length,
      changes_requested: submissions.filter(s => s.status === 'changes_requested').length,
      resubmitted: submissions.filter(s => s.status === 'resubmitted').length
    };

    // Calculate milestone completion
    const milestones = group.project.milestones.map(milestone => {
      const milestoneSubmissions = submissions.filter(s => 
        s.milestone && s.milestone.toString() === milestone._id.toString()
      );
      
      const completedSubmissions = milestoneSubmissions.filter(s => 
        s.status === 'approved'
      ).length;

      return {
        title: milestone.title,
        completionPercentage: milestoneSubmissions.length > 0 
          ? (completedSubmissions / milestoneSubmissions.length) * 100 
          : 0
      };
    });

    // Get activity timeline (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const activities = await Submission.aggregate([
      {
        $match: {
          group: new mongoose.Types.ObjectId(groupId),
          createdAt: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    const activityTimeline = activities.map(activity => ({
      date: activity._id,
      count: activity.count
    }));

    // Prepare progress data
    const progressData = {
      groupId: group._id,
      groupName: group.name,
      project: {
        id: group.project._id,
        title: group.project.title
      },
      guide: {
        id: group.guide._id,
        name: group.guide.name,
        email: group.guide.email
      },
      students: group.students.map(student => ({
        id: student._id,
        name: student.name,
        email: student.email
      })),
      submissionStatus,
      milestones,
      activityTimeline
    };

    res.status(200).json({
      success: true,
      data: progressData
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Remove guide from group
 * @route DELETE /api/groups/:id/guide
 * @access Private (Coordinator only)
 */
exports.removeGuide = async (req, res, next) => {
  try {
    // Find the group
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found',
      });
    }

    // Check if user is a coordinator
    if (req.user.role !== 'coordinator') {
      return res.status(403).json({
        success: false,
        message: 'Only coordinators can remove guides from groups',
      });
    }

    // Store the current guide info for notification
    const currentGuideId = group.guide;
    const currentGuide = await User.findById(currentGuideId);

    // Remove the guide by setting to null
    group.guide = null;
    await group.save();

    // Update the group status if needed
    if (group.status === 'active') {
      group.status = 'forming';
      await group.save();
    }

    // Populate group details for response
    await group.populate([
      { path: 'project', select: 'title' },
      { path: 'students', select: 'name email' },
    ]);

    // Notify the removed guide
    if (currentGuide) {
      await Notification.createNotification({
        recipient: currentGuideId,
        sender: req.user.id,
        type: 'guide_removed',
        title: 'Removed as Guide',
        message: `You have been removed as guide for the group "${group.name}"`,
        relatedResource: {
          type: 'group',
          id: group._id,
        },
      });
    }

    // Notify the students in the group
    if (group.students && group.students.length > 0) {
      await Notification.notifyMany(
        group.students.map(student => student._id),
        {
          sender: req.user.id,
          type: 'guide_changed',
          title: 'Guide Removed',
          message: `The guide for your group "${group.name}" has been removed`,
          link: `/groups/${group._id}`,
          relatedResource: {
            type: 'group',
            id: group._id,
          },
        }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Guide removed from group successfully',
      data: group,
    });
  } catch (error) {
    next(error);
  }
}; 