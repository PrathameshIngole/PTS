const Project = require('../models/Project');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Group = require('../models/Group');
const Submission = require('../models/Submission');
const mongoose = require('mongoose');

/**
 * Get all projects
 * @route GET /api/projects
 * @access Private
 */
exports.getProjects = async (req, res, next) => {
  try {
    // Parse query parameters
    const status = req.query.status;
    const coordinator = req.query.coordinator;
    const guide = req.query.guide;
    const searchTerm = req.query.search;
    const titleSearch = req.query.title;
    const guideSearch = req.query.guide;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    console.log('Search parameters:', { 
      status, 
      coordinator, 
      guide, 
      searchTerm,
      titleSearch,
      guideSearch,
      page,
      limit
    });
    
    const query = {};
    
    // Filter by status if provided
    if (status) {
      query.status = status;
    }
    
    // Filter by coordinator if provided
    if (coordinator) {
      query.coordinator = coordinator;
    }
    
    // Handle different search scenarios
    if (titleSearch) {
      // Search by title - case insensitive
      query.title = { $regex: new RegExp(titleSearch, 'i') };
    } else if (guideSearch) {
      // For guide search, we need to find guides first then filter projects
      const guides = await User.find({ 
        name: { $regex: new RegExp(guideSearch, 'i') },
        role: 'guide' 
      }).select('_id');
      
      const guideIds = guides.map(g => g._id);
      
      // Now get all groups with these guides
      const groups = await Group.find({ guide: { $in: guideIds } }).select('project');
      const projectIds = groups.map(g => g.project);
      
      // Add to query
      if (projectIds.length > 0) {
        query._id = { $in: projectIds };
      } else {
        // If no guides match, return empty result immediately
        return res.status(200).json({
          success: true,
          count: 0,
          data: [],
          pagination: {
            page,
            limit,
            totalPages: 0,
            total: 0
          }
        });
      }
    } else if (searchTerm) {
      // General search across multiple fields
      query.$or = [
        { title: { $regex: new RegExp(searchTerm, 'i') } },
        { description: { $regex: new RegExp(searchTerm, 'i') } }
      ];
      
      // Also search for guides with matching names
      const guides = await User.find({ 
        name: { $regex: new RegExp(searchTerm, 'i') },
        role: 'guide' 
      }).select('_id');
      
      if (guides.length > 0) {
        const guideIds = guides.map(g => g._id);
        const groups = await Group.find({ guide: { $in: guideIds } }).select('project');
        const projectIds = groups.map(g => g.project);
        
        if (projectIds.length > 0) {
          // Add to the $or query
          query.$or.push({ _id: { $in: projectIds } });
        }
      }
    }
    
    // If user is a student, only show projects for their group
    if (req.user.role === 'student') {
      const studentGroups = await Group.find({ students: req.user.id }).select('project');
      const projectIds = studentGroups.map(group => group.project);
      // Add to existing query
      if (query._id) {
        query._id = { $in: projectIds.filter(id => query._id.$in.includes(id)) };
      } else {
        query._id = { $in: projectIds };
      }
    }
    
    // If user is a guide, only show their assigned projects
    if (req.user.role === 'guide') {
      const guideGroups = await Group.find({ guide: req.user.id }).select('project');
      const projectIds = guideGroups.map(group => group.project);
      // Add to existing query
      if (query._id) {
        query._id = { $in: projectIds.filter(id => query._id.$in.includes(id)) };
      } else {
        query._id = { $in: projectIds };
      }
    }

    // Count total matching documents
    const total = await Project.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    // Find projects with appropriate population and pagination
    const projects = await Project.find(query)
      .populate('coordinator', 'name email')
      .populate('guide', 'name email')
      .populate({
        path: 'groups',
        populate: [
          { path: 'guide', select: 'name email' },
          { path: 'students', select: 'name email' }
        ]
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Add group count to each project
    const projectsWithGroupCount = projects.map(project => {
      const projectObj = project.toObject();
      projectObj.groupCount = project.groups ? project.groups.length : 0;
      return projectObj;
    });

    res.status(200).json({
      success: true,
      count: projectsWithGroupCount.length,
      data: projectsWithGroupCount,
      pagination: {
        page,
        limit,
        totalPages,
        total
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get project by ID
 * @route GET /api/projects/:id
 * @access Private
 */
exports.getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('coordinator', 'name email')
      .populate('guide', 'name email')
      .populate({
        path: 'groups',
        populate: [
          { path: 'guide', select: 'name email' },
          { path: 'students', select: 'name email' }
        ]
      });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    res.status(200).json({
      success: true,
      data: project,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create project
 * @route POST /api/projects
 * @access Private (Coordinator only)
 */
exports.createProject = async (req, res, next) => {
  try {
    // Only set coordinator to current user if not already specified
    if (!req.body.coordinator) {
      req.body.coordinator = req.user.id;
    }

    // If students are provided but initialGroupMembers isn't, extract names from student data
    if (req.body.students && req.body.students.length > 0 && (!req.body.initialGroupMembers || req.body.initialGroupMembers.length === 0)) {
      try {
        // Try to find student names if student IDs are provided
        const studentData = await User.find({ _id: { $in: req.body.students } }).select('name');
        if (studentData && studentData.length > 0) {
          req.body.initialGroupMembers = studentData.map(s => s.name);
        }
      } catch (err) {
        console.log('Error fetching student names:', err.message);
      }
    }

    // Create project
    const project = await Project.create(req.body);
    
    // If initial group members are provided, create a group
    if (req.body.initialGroupMembers && req.body.initialGroupMembers.length > 0) {
      // Extract student IDs and emails
      const studentIds = [];
      const studentEmails = [];
      const studentNames = [];
      
      req.body.initialGroupMembers.forEach(member => {
        if (typeof member === 'object' && member._id) {
          studentIds.push(member._id);
          if (member.name) studentNames.push(member.name);
        } else if (typeof member === 'string') {
          if (member.includes('@')) {
            studentEmails.push(member);
          } else {
            studentNames.push(member);
          }
        }
      });
      
      // Find students by IDs
      const studentsById = studentIds.length > 0 ? 
        await User.find({ _id: { $in: studentIds }, role: 'student' }).select('_id name') : [];
      
      // Find students by emails
      const studentsByEmail = studentEmails.length > 0 ?
        await User.find({ email: { $in: studentEmails }, role: 'student' }).select('_id name') : [];
      
      // Combine all found students
      const allStudents = [...studentsById, ...studentsByEmail];
      
      // Ensure project has the correct initialGroupMembers list from all sources
      if (allStudents.length > 0 || studentNames.length > 0) {
        // Combine all student names found
        const allNames = [
          ...studentsById.map(s => s.name),
          ...studentsByEmail.map(s => s.name),
          ...studentNames
        ].filter(name => name && name.trim() !== '');
        
        // Update the project with names if we found any
        if (allNames.length > 0) {
          await Project.findByIdAndUpdate(project._id, {
            initialGroupMembers: allNames
          });
        }
      }

      // If we found any students, create a group
      if (allStudents.length > 0) {
        // Get all student IDs
        const studentIds = allStudents.map(student => student._id);
        
        console.log('==== PROJECT CREATION WITH STUDENTS ====');
        console.log('Creating project:', project.title);
        console.log('Student IDs:', JSON.stringify(studentIds));
        
        // Check if all students are from the same department and class
        const validationResult = await Group.validateStudentCompatibility(studentIds);
        const { isValid, referenceStudent, incompatibleStudents } = validationResult;
        
        console.log('Student compatibility check result:', isValid ? 'PASSED' : 'FAILED');
        console.log('Full validation result:', JSON.stringify(validationResult));
        
        if (!isValid) {
          // Delete the project since validation failed
          console.log('Validation failed - deleting project and returning error');
          await Project.findByIdAndDelete(project._id);
          
          return res.status(400).json({
            success: false,
            message: 'All students in a group must be from the same department and class',
            referenceStudent,
            incompatibleStudents
          });
        }
        
        // Check if any students are already assigned to other groups
        const conflictResult = await Group.checkStudentAssignments(studentIds);
        const { hasConflicts, conflictDetails } = conflictResult;
        
        console.log('Student assignment conflict check:', hasConflicts ? 'CONFLICTS FOUND' : 'NO CONFLICTS');
        
        if (hasConflicts) {
          // Delete the project since validation failed
          console.log('Students already assigned to other groups - deleting project');
          await Project.findByIdAndDelete(project._id);
          
          return res.status(400).json({
            success: false,
            message: 'One or more students are already assigned to other groups',
            details: conflictDetails
          });
        }
        
        // Get guide - use the guide specified in the project, or the current user if they're a guide
        const guideId = project.guide || (req.user.role === 'guide' ? req.user.id : null);
        
        await Group.create({
          name: `${project.title} - Group 1`,
          project: project._id,
          guide: guideId,
          students: allStudents.map(student => student._id),
          isActive: true
        });
        
        // If guide was assigned, notify them about the new group
        if (guideId) {
          await Notification.create({
            recipient: guideId,
            type: 'group_assigned',
            title: 'New Group Assigned',
            message: `You have been assigned as a guide for a new group in the project "${project.title}"`,
            sender: req.user.id,
            link: `/projects/${project._id}`,
            relatedResource: {
              type: 'project',
              id: project._id
            }
          });
        }
        
        // Notify students about being added to the group
        await Notification.notifyMany(
          allStudents.map(student => student._id),
          {
            type: 'group_joined',
            title: 'Added to Project Group',
            message: `You have been added to a group for the project "${project.title}"`,
            sender: req.user.id,
            link: `/projects/${project._id}`,
            relatedResource: {
              type: 'project',
              id: project._id
            }
          }
        );
      }
    } else {
      // Create an empty group even if no students were specified
      await Group.create({
        name: `${project.title} - Group 1`,
        project: project._id,
        guide: project.guide || (req.user.role === 'guide' ? req.user.id : null),
        students: [],
        isActive: true
      });
    }

    // Notify guides about new project
    const guides = await User.find({ role: 'guide' }).select('_id');
    if (guides.length > 0) {
      await Notification.notifyMany(
        guides.map(guide => guide._id),
        {
          type: 'project_assigned',
          title: 'New Project Available',
          message: `A new project "${project.title}" has been created.`,
          sender: req.user.id,
          link: `/projects/${project._id}`,
          relatedResource: {
            type: 'project',
            id: project._id
          }
        }
      );
    }

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: project,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update project
 * @route PUT /api/projects/:id
 * @access Private (Coordinator or Guide)
 */
exports.updateProject = async (req, res, next) => {
  try {
    // Find the project first
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }
    
    // If user is a guide, they can only update projects they are assigned to
    if (req.user.role === 'guide') {
      // Get groups for this project where the guide is assigned
      const guideGroups = await Group.find({
        project: project._id,
        guide: req.user.id
      });
      
      // If the guide isn't assigned to any groups in this project
      if (guideGroups.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to update this project',
        });
      }
    }

    // If students are updated, update initialGroupMembers too
    if (req.body.students && Array.isArray(req.body.students)) {
      try {
        // Get student names from their IDs
        const studentIds = req.body.students.filter(id => id && id.trim() !== '');
        if (studentIds.length > 0) {
          const studentData = await User.find({ _id: { $in: studentIds } }).select('name');
          if (studentData && studentData.length > 0) {
            req.body.initialGroupMembers = studentData.map(s => s.name).filter(name => name && name.trim() !== '');
          }
        }
      } catch (err) {
        console.log('Error updating initialGroupMembers during project update:', err.message);
      }
    }

    // Update project
    const updatedProject = await Project.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    // If guide was changed, update the guide for all groups of this project
    if (req.body.guide && req.body.guide !== project.guide) {
      await Group.updateMany(
        { project: project._id },
        { guide: req.body.guide }
      );
      
      // Notify the new guide about being assigned to the project groups
      await Notification.create({
        recipient: req.body.guide,
        type: 'guide_assigned',
        title: 'Assigned as Guide',
        message: `You have been assigned as a guide for the project "${updatedProject.title}"`,
        sender: req.user.id,
        link: `/projects/${updatedProject._id}`,
        relatedResource: {
          type: 'project',
          id: updatedProject._id
        }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      data: updatedProject,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete project
 * @route DELETE /api/projects/:id
 * @access Private (Coordinator or Guide)
 */
exports.deleteProject = async (req, res, next) => {
  try {
    // Find the project
    const project = await Project.findById(req.params.id);
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }
    
    // If user is a guide, they can only delete projects they are assigned to
    if (req.user.role === 'guide') {
      // Get groups for this project where the guide is assigned
      const guideGroups = await Group.find({
        project: project._id,
        guide: req.user.id
      });
      
      // If the guide isn't assigned to any groups in this project
      if (guideGroups.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to delete this project',
        });
      }
    }
    
    // Delete associated groups first
    await Group.deleteMany({ project: project._id });
    
    // Delete the project
    await project.deleteOne();
    
    res.status(200).json({
      success: true,
      message: 'Project deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Add milestone to project
 * @route POST /api/projects/:id/milestones
 * @access Private (Coordinator or Guide)
 */
exports.addMilestone = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Check if user has permission to add milestones
    if (req.user.role === 'guide') {
      const isGuideInProject = await Group.exists({
        project: project._id,
        guide: req.user.id
      });

      if (!isGuideInProject) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to add milestones to this project',
        });
      }
    }

    const milestone = {
      title: req.body.title,
      description: req.body.description,
      dueDate: req.body.dueDate,
      status: 'pending'
    };

    project.milestones.push(milestone);
    await project.save();

    res.status(201).json({
      success: true,
      data: milestone,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update milestone
 * @route PUT /api/projects/:id/milestones/:milestoneId
 * @access Private (Coordinator or Guide)
 */
exports.updateMilestone = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Check if user has permission to update milestones
    if (req.user.role === 'guide') {
      const isGuideInProject = await Group.exists({
        project: project._id,
        guide: req.user.id
      });

      if (!isGuideInProject) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to update milestones in this project',
        });
      }
    }

    const milestone = project.milestones.id(req.params.milestoneId);

    if (!milestone) {
      return res.status(404).json({
        success: false,
        message: 'Milestone not found',
      });
    }

    if (req.body.title) milestone.title = req.body.title;
    if (req.body.description) milestone.description = req.body.description;
    if (req.body.dueDate) milestone.dueDate = req.body.dueDate;
    if (req.body.status) milestone.status = req.body.status;

    await project.save();

    res.status(200).json({
      success: true,
      data: milestone,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete milestone
 * @route DELETE /api/projects/:id/milestones/:milestoneId
 * @access Private (Coordinator or Guide)
 */
exports.deleteMilestone = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found',
      });
    }

    // Check if user has permission to delete milestones
    if (req.user.role === 'guide') {
      const isGuideInProject = await Group.exists({
        project: project._id,
        guide: req.user.id
      });

      if (!isGuideInProject) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to delete milestones from this project',
        });
      }
    }

    const milestone = project.milestones.id(req.params.milestoneId);

    if (!milestone) {
      return res.status(404).json({
        success: false,
        message: 'Milestone not found',
      });
    }

    milestone.remove();
    await project.save();

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    next(error);
  }
}; 