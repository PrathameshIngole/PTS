const Submission = require('../models/Submission');
const Group = require('../models/Group');
const Project = require('../models/Project');
const Notification = require('../models/Notification');
const User = require('../models/User');

/**
 * Utility function to log API request info
 */
const logApiRequest = (req, res, context) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${context} | User: ${req.user.id} (${req.user.role}) | URL: ${req.originalUrl}`);
  
  // Add cache-busting headers when needed
  if (req.method === 'GET') {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Expires', '0');
    res.set('Pragma', 'no-cache');
  }
};

/**
 * Get all submissions
 * @route GET /api/submissions
 * @access Private
 */
exports.getSubmissions = async (req, res, next) => {
  try {
    // Parse query parameters
    const projectId = req.query.project;
    const groupId = req.query.group;
    const status = req.query.status;
    const milestone = req.query.milestone;
    const query = {};
    
    // Filter by project if provided
    if (projectId) {
      query.project = projectId;
    }
    
    // Filter by group if provided
    if (groupId) {
      query.group = groupId;
    }
    
    // Filter by status if provided
    if (status) {
      query.status = status;
    }
    
    // Filter by milestone if provided
    if (milestone) {
      query.milestone = milestone;
    }
    
    // If user is a student, only show submissions from their group
    if (req.user.role === 'student') {
      const studentGroups = await Group.find({ students: req.user.id }).select('_id');
      if (studentGroups.length === 0) {
        return res.status(200).json({
          success: true,
          count: 0,
          data: [],
        });
      }
      
      query.group = { $in: studentGroups.map(group => group._id) };
    }
    
    // If user is a guide, only show submissions from groups they are guiding
    if (req.user.role === 'guide') {
      const guidedGroups = await Group.find({ guide: req.user.id }).select('_id');
      if (guidedGroups.length === 0) {
        return res.status(200).json({
          success: true,
          count: 0,
          data: [],
        });
      }
      
      query.group = { $in: guidedGroups.map(group => group._id) };
    }

    // Find submissions
    const submissions = await Submission.find(query)
      .populate('project', 'title')
      .populate('group', 'name')
      .populate('submittedBy', 'name email')
      .populate('feedback.providedBy', 'name role')
      .populate('studentResponse.submittedBy', 'name email')
      .sort({ submissionDate: -1 });

    res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single submission
 * @route GET /api/submissions/:id
 * @access Private
 */
exports.getSubmission = async (req, res, next) => {
  try {
    logApiRequest(req, res, 'getSubmission');
    console.log('Getting submission with ID:', req.params.id);
    console.log('User requesting:', {
      id: req.user.id,
      role: req.user.role
    });
    
    // Find submission by ID without population first to check existence
    const submissionExists = await Submission.findById(req.params.id);
    
    if (!submissionExists) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found',
      });
    }

    // Find the group associated with this submission
    const group = await Group.findById(submissionExists.group);
    
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found for this submission',
      });
    }

    // Check permissions
    const isGuide = req.user.role === 'guide' && group.guide.toString() === req.user.id;
    const isCoordinator = req.user.role === 'coordinator';
    const isStudent = req.user.role === 'student' && group.students.includes(req.user.id);
    const isAdmin = req.user.role === 'admin';

    if (!isGuide && !isCoordinator && !isStudent && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this submission. Only the assigned guide, coordinator, or group members can access this page.'
      });
    }
    
    // Now safely populate the related fields
    try {
      // Find submission by ID and populate related fields
      const submission = await Submission.findById(req.params.id)
        .populate('project', 'title description')
        .populate({
          path: 'group',
          select: 'name students guide',
          populate: {
            path: 'guide',
            select: 'name email _id'
          }
        })
        .populate('submittedBy', 'name email')
        .populate('feedback.providedBy', 'name email')
        .populate('studentResponse.submittedBy', 'name email');

      // Log populated data to help debug
      console.log('Submission found:', {
        id: submission._id,
        title: submission.title,
        group: submission.group ? {
          id: submission.group._id,
          name: submission.group.name,
          guide: submission.group.guide ? {
            id: submission.group.guide._id,
            name: submission.group.guide.name
          } : 'No guide'
        } : 'No group',
        submittedBy: submission.submittedBy ? {
          id: submission.submittedBy._id,
          name: submission.submittedBy.name
        } : 'Unknown',
        studentResponse: submission.studentResponse ? {
          submittedBy: submission.studentResponse.submittedBy ? {
            id: submission.studentResponse.submittedBy._id,
            name: submission.studentResponse.submittedBy.name
          } : 'Unknown'
        } : 'No response'
      });
      
      res.status(200).json({
        success: true,
        message: 'Submission retrieved successfully',
        data: submission,
      });
    } catch (populateError) {
      console.error('Error during population:', populateError);
      
      // Return the submission without full population
      res.status(200).json({
        success: true,
        message: 'Submission retrieved with limited details due to an error',
        data: submissionExists,
        warning: 'Some related data could not be populated'
      });
    }
  } catch (error) {
    console.error('Error in getSubmission:', error);
    next(error);
  }
};

/**
 * Create submission
 * @route POST /api/submissions
 * @access Private (Student)
 */
exports.createSubmission = async (req, res, next) => {
  try {
    const { title, description, project, group, milestone, attachments, forceCreate, bypassValidation, requireGuideVerification, deadline } = req.body;
    
    console.log('Creating submission with data:', {
      title: title ? (title.length > 30 ? title.substring(0, 30) + '...' : title) : null,
      user: {
        id: req.user.id,
        role: req.user.role
      },
      project,
      group,
      hasAttachments: attachments ? attachments.length : 0,
      forceCreate: !!forceCreate,
      bypassValidation: !!bypassValidation,
      requireGuideVerification: !!requireGuideVerification,
      hasDeadline: !!deadline
    });

    // Validate required fields first
    if (!title || !title.trim()) {
      console.error('Validation error: Missing title');
      return res.status(400).json({
        success: false,
        message: 'Submission title is required',
      });
    }

    if (!project) {
      console.error('Validation error: Missing project');
      return res.status(400).json({
        success: false,
        message: 'Project is required',
      });
    }

    if (!group) {
      console.error('Validation error: Missing group');
      return res.status(400).json({
        success: false,
        message: 'Group is required',
      });
    }

    // Check if project exists
    try {
      const projectExists = await Project.findById(project);
      if (!projectExists) {
        console.error(`Project not found with ID: ${project}`);
        return res.status(404).json({
          success: false,
          message: 'Project not found',
        });
      }
      console.log(`Found project: ${projectExists.title} (${projectExists._id})`);
    } catch (projectErr) {
      console.error('Error finding project:', projectErr);
      return res.status(400).json({
        success: false,
        message: `Invalid project: ${projectErr.message}`,
      });
    }

    // Check if group exists
    let groupExists;
    try {
      groupExists = await Group.findById(group).populate('project');
      if (!groupExists) {
        console.error(`Group not found with ID: ${group}`);
        return res.status(404).json({
          success: false,
          message: 'Group not found',
        });
      }
      console.log(`Found group: ${groupExists.name} (${groupExists._id})`);
      
      // Debug - log the group's project
      console.log('Group project:', 
        groupExists.project ? 
          `${groupExists.project.title} (${groupExists.project._id})` : 
          'No project associated'
      );
      
      // Check if the provided project matches the group's project
      if (groupExists.project && groupExists.project._id.toString() !== project.toString()) {
        console.warn(`Project mismatch: Provided=${project}, Group's project=${groupExists.project._id}`);
        
        if (!bypassValidation && !forceCreate) {
          return res.status(400).json({
            success: false,
            message: 'The provided project does not match the group\'s project',
          });
        } else {
          console.log('Bypassing project mismatch check due to forceCreate flag');
        }
      }
    } catch (groupErr) {
      console.error('Error finding group:', groupErr);
      return res.status(400).json({
        success: false,
        message: `Invalid group: ${groupErr.message}`,
      });
    }

    // Check if user belongs to the group or is authorized to create a submission
    const isGroupMember = groupExists.students.some(
      studentId => studentId.toString() === req.user.id
    );
    const isGuideOfGroup = groupExists.guide && groupExists.guide.toString() === req.user.id;
    const isCoordinator = req.user.role === 'coordinator';
    
    console.log('Authorization check:', {
      userRole: req.user.role,
      isGroupMember,
      isGuideOfGroup,
      isCoordinator
    });
    
    if (!isGroupMember && !isGuideOfGroup && !isCoordinator) {
      console.error('Authorization failed: User is not a member, guide of the group, or a coordinator');
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to create submissions for this group',
      });
    }

    // Create submission
    try {
      // If a guide or coordinator is creating the submission, allow them to specify the actual student submitter
      let submitter = req.user.id;
      
      // If the user is a guide or coordinator and studentSubmitter is provided, use that instead
      if ((isGuideOfGroup || isCoordinator) && req.body.studentSubmitter) {
        // Verify the specified student belongs to the group
        const isValidStudent = groupExists.students.some(
          studentId => studentId.toString() === req.body.studentSubmitter
        );
        
        if (isValidStudent) {
          submitter = req.body.studentSubmitter;
          console.log(`Guide/Coordinator creating submission on behalf of student: ${submitter}`);
        } else {
          console.warn(`Invalid studentSubmitter specified: ${req.body.studentSubmitter}`);
        }
      }
      
      const submission = await Submission.create({
        title,
        description,
        project,
        group,
        milestone,
        submittedBy: submitter,
        attachments: attachments || [],
        requireGuideVerification,
        deadline: deadline || null,
      });

      console.log(`Submission created successfully with ID: ${submission._id}`);

      // Populate submission details
      await submission.populate([
        { path: 'project', select: 'title' },
        { path: 'group', select: 'name guide' },
        { path: 'submittedBy', select: 'name email' },
      ]);

      // Notify group guide
      if (groupExists.guide && groupExists.guide.toString() !== req.user.id) {
        try {
          await Notification.createNotification({
            recipient: groupExists.guide,
            sender: req.user.id,
            type: 'submission_made',
            title: 'New Submission',
            message: `Group "${groupExists.name}" has submitted "${title}"`,
            link: `/submissions/${submission._id}`,
            relatedResource: {
              type: 'submission',
              id: submission._id
            }
          });
          console.log('Guide notification created');
        } catch (notifyErr) {
          console.error('Failed to notify guide:', notifyErr);
          // Continue execution even if notification fails
        }
      }

      // Notify other group members
      try {
        const otherMembers = groupExists.students.filter(
          studentId => studentId.toString() !== req.user.id
        );
        
        if (otherMembers.length > 0) {
          await Notification.notifyMany(
            otherMembers,
            {
              sender: req.user.id,
              type: 'submission_made',
              title: 'New Group Submission',
              message: `Your group "${groupExists.name}" has a new submission: "${title}"`,
              link: `/submissions/${submission._id}`,
              relatedResource: {
                type: 'submission',
                id: submission._id
              }
            }
          );
          console.log(`Notified ${otherMembers.length} group members`);
        }
      } catch (memberNotifyErr) {
        console.error('Failed to notify group members:', memberNotifyErr);
        // Continue execution even if notification fails
      }

      res.status(201).json({
        success: true,
        message: 'Submission created successfully',
        data: submission,
      });
    } catch (submissionErr) {
      console.error('Error creating submission:', submissionErr);
      
      // Check if this is a validation error
      if (submissionErr.name === 'ValidationError') {
        const validationErrors = Object.values(submissionErr.errors).map(err => err.message);
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: validationErrors
        });
      }
      
      throw submissionErr; // Let the global error handler catch this
    }
  } catch (error) {
    console.error('Unexpected error in createSubmission:', error);
    next(error);
  }
};

/**
 * Update submission
 * @route PUT /api/submissions/:id
 * @access Private (Student or Coordinator)
 */
exports.updateSubmission = async (req, res, next) => {
  try {
    const { title, description, attachments } = req.body;

    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found',
      });
    }

    // Check if user is authorized to update this submission
    const isSubmitter = submission.submittedBy.toString() === req.user.id;
    const isCoordinator = req.user.role === 'coordinator';
    
    if (!isSubmitter && !isCoordinator) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this submission',
      });
    }

    // Update submission
    submission.title = title || submission.title;
    submission.description = description || submission.description;
    
    if (attachments) {
      submission.attachments = attachments;
    }

    // If submission was previously reviewed, mark as resubmitted
    if (submission.status === 'changes_requested') {
      submission.status = 'resubmitted';
    }

    await submission.save();
    
    // Populate submission details
    await submission.populate([
      { path: 'project', select: 'title' },
      { path: 'group', select: 'name guide' },
      { path: 'submittedBy', select: 'name email' },
      { path: 'feedback.providedBy', select: 'name role' },
    ]);

    // Notify guide if submission was resubmitted
    if (submission.status === 'resubmitted') {
      const group = await Group.findById(submission.group._id).populate('guide');
      
      await Notification.createNotification({
        recipient: group.guide._id,
        sender: req.user.id,
        type: 'submission_made',
        title: 'Submission Revised',
        message: `Group "${group.name}" has revised their submission "${submission.title}"`,
        link: `/submissions/${submission._id}`,
        relatedResource: {
          type: 'submission',
          id: submission._id
        }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Submission updated successfully',
      data: submission,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete submission
 * @route DELETE /api/submissions/:id
 * @access Private (Submitter, Guide of the group, or Coordinator)
 */
exports.deleteSubmission = async (req, res, next) => {
  try {
    console.log('Delete submission request for ID:', req.params.id);
    console.log('User requesting delete:', {
      userId: req.user.id,
      userRole: req.user.role
    });
    
    const submission = await Submission.findById(req.params.id)
      .populate({
        path: 'group',
        select: 'guide name'
      });

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found',
      });
    }

    console.log('Delete submission request:', {
      submissionId: submission._id,
      userId: req.user.id,
      userRole: req.user.role,
      groupInfo: submission.group ? {
        id: submission.group._id,
        name: submission.group.name,
        guideId: submission.group.guide 
          ? (typeof submission.group.guide === 'object' ? submission.group.guide._id : submission.group.guide)
          : 'No guide'
      } : 'No group',
      submittedById: submission.submittedBy
    });
    
    // Check if user is authorized to delete this submission
    const isSubmitter = submission.submittedBy && 
                        submission.submittedBy.toString() === req.user.id;
    const isCoordinator = req.user.role === 'coordinator';
    
    // Check if user is the guide assigned to this group
    let isGuideOfGroup = false;
    if (req.user.role === 'guide' && submission.group && submission.group.guide) {
      // Handle case where guide is either a string ID or an object
      const guideId = typeof submission.group.guide === 'object' 
        ? submission.group.guide._id.toString() 
        : submission.group.guide.toString();
      
      isGuideOfGroup = guideId === req.user.id;
      
      console.log('Guide permission check:', {
        guideId,
        userId: req.user.id,
        isMatch: guideId === req.user.id
      });
    }
    
    console.log('Permission check:', {
      isSubmitter,
      isCoordinator,
      isGuideOfGroup,
    });
    
    if (!isSubmitter && !isCoordinator && !isGuideOfGroup) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this submission',
      });
    }

    await submission.deleteOne();
    console.log('Submission deleted successfully');

    res.status(200).json({
      success: true,
      message: 'Submission deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting submission:', error);
    next(error);
  }
};

/**
 * Add feedback to submission
 * @route POST /api/submissions/:id/feedback
 * @access Private (Guide or Coordinator)
 */
exports.addFeedback = async (req, res, next) => {
  try {
    const { content, status } = req.body;

    const submission = await Submission.findById(req.params.id)
      .populate('group');

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found',
      });
    }

    // Check if user is authorized to provide feedback
    const group = await Group.findById(submission.group._id);
    const isGuide = group.guide.toString() === req.user.id;
    const isCoordinator = req.user.role === 'coordinator';
    
    if (!isGuide && !isCoordinator) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to provide feedback on this submission',
      });
    }

    // Add feedback
    submission.feedback = {
      content,
      providedBy: req.user.id,
      dateProvided: Date.now(),
      attachments: attachments || []
    };

    // Update status if provided
    if (status) {
      // Validate status
      if (!['pending', 'approved', 'changes_requested'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status. Use "pending", "approved", or "changes_requested"',
        });
      }
      
      submission.status = status;
    }

    await submission.save();
    
    // Populate submission details
    await submission.populate([
      { path: 'project', select: 'title' },
      { path: 'group', select: 'name guide students' },
      { path: 'submittedBy', select: 'name email' },
      { path: 'feedback.providedBy', select: 'name role' },
    ]);

    // Determine notification type based on status
    let notificationType = 'submission_made';
    let notificationTitle = 'Feedback Added';
    
    if (status === 'approved') {
      notificationType = 'submission_approved';
      notificationTitle = 'Submission Approved';
    } else if (status === 'changes_requested') {
      notificationType = 'submission_rejected';
      notificationTitle = 'Changes Requested';
    }

    // Notify submitter and group members
    const notificationRecipients = group.students;
    
    await Notification.notifyMany(
      notificationRecipients,
      {
        sender: req.user.id,
        type: notificationType,
        title: notificationTitle,
        message: `Feedback added to submission "${submission.title}"`,
        link: `/submissions/${submission._id}`,
        relatedResource: {
          type: 'submission',
          id: submission._id
        }
      }
    );

    res.status(200).json({
      success: true,
      message: 'Feedback added successfully',
      data: submission,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create revision of a submission
 * @route POST /api/submissions/:id/revisions
 * @access Private (Student)
 */
exports.createRevision = async (req, res, next) => {
  try {
    const { title, description, attachments } = req.body;

    const originalSubmission = await Submission.findById(req.params.id);

    if (!originalSubmission) {
      return res.status(404).json({
        success: false,
        message: 'Original submission not found',
      });
    }

    // Check if user belongs to the group
    const group = await Group.findById(originalSubmission.group);
    const isGroupMember = group.students.includes(req.user.id);
    
    if (!isGroupMember && req.user.role === 'student') {
      return res.status(403).json({
        success: false,
        message: 'You can only revise submissions for your own group',
      });
    }

    // Get revision count
    const revisionCount = await Submission.countDocuments({
      'revision.originalSubmission': originalSubmission._id,
    });

    // Create revision submission
    const revision = await Submission.create({
      title: title || `${originalSubmission.title} (Revision ${revisionCount + 1})`,
      description: description || originalSubmission.description,
      project: originalSubmission.project,
      group: originalSubmission.group,
      milestone: originalSubmission.milestone,
      submittedBy: req.user.id,
      attachments: attachments || [],
      revision: {
        isRevision: true,
        originalSubmission: originalSubmission._id,
        revisionNumber: revisionCount + 1,
      },
    });

    // Populate submission details
    await revision.populate([
      { path: 'project', select: 'title' },
      { path: 'group', select: 'name guide' },
      { path: 'submittedBy', select: 'name email' },
    ]);

    // Notify guide
    await Notification.createNotification({
      recipient: group.guide,
      sender: req.user.id,
      type: 'submission_made',
      title: 'Submission Revised',
      message: `Group "${group.name}" has submitted a revision for "${originalSubmission.title}"`,
      link: `/submissions/${revision._id}`,
      relatedResource: {
        type: 'submission',
        id: revision._id
      }
    });

    // Notify other group members
    const otherMembers = group.students.filter(
      studentId => studentId.toString() !== req.user.id
    );
    
    if (otherMembers.length > 0) {
      await Notification.notifyMany(
        otherMembers,
        {
          sender: req.user.id,
          type: 'submission_made',
          title: 'Submission Revised',
          message: `Your group has submitted a revision for "${originalSubmission.title}"`,
          link: `/submissions/${revision._id}`,
          relatedResource: {
            type: 'submission',
            id: revision._id
          }
        }
      );
    }

    res.status(201).json({
      success: true,
      message: 'Revision created successfully',
      data: revision,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Submit student response to a submission
 * @route POST /api/submissions/:id/response
 * @access Private (Student)
 */
exports.submitResponse = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { text, attachments } = req.body;
    
    console.log('Received submission response:', { 
      submissionId: id, 
      text: text ? (text.length > 20 ? text.substring(0, 20) + '...' : text) : '(empty)',
      attachments: attachments || [] 
    });
    
    // Verify the submission exists
    const submission = await Submission.findById(id)
      .populate('group');
      
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }
    
    console.log('Submission found:', { 
      title: submission.title,
      groupId: submission.group._id,
      studentCount: submission.group.students ? submission.group.students.length : 0
    });
    
    // Verify the user is a student in the group
    const isStudentInGroup = submission.group.students.some(
      student => student.toString() === req.user.id
    );
    
    if (!isStudentInGroup) {
      console.log('Authorization failed. User not in group:', {
        userId: req.user.id,
        userRole: req.user.role
      });
      
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to respond to this submission'
      });
    }
    
    // Create or update student response
    submission.studentResponse = {
      text,
      attachments: attachments || [],
      submittedBy: req.user.id,
      submittedAt: Date.now()
    };
    
    // Update submission status
    if (submission.status === 'pending') {
      submission.status = 'submitted';
    } else if (submission.status === 'changes_requested') {
      submission.status = 'resubmitted';
    }
    
    await submission.save();
    console.log('Student response saved successfully');
    
    // Load the full populated submission with proper user names
    const populatedSubmission = await Submission.findById(submission._id)
      .populate('group')
      .populate('submittedBy', 'name email')
      .populate('studentResponse.submittedBy', 'name email');
    
    // Notify guide about the response
    if (submission.group.guide) {
      try {
        await Notification.create({
          recipient: submission.group.guide,
          type: 'submission_made', // Use valid notification type
          title: 'New Submission Response',
          message: `A student has responded to submission "${submission.title}"`,
          sender: req.user.id,
          link: `/submissions/${submission._id}`,
          relatedResource: {
            type: 'submission',
            id: submission._id
          }
        });
        console.log('Guide notification created');
      } catch (notificationError) {
        console.error('Failed to create notification:', notificationError);
        // Continue execution even if notification fails
      }
    }
    
    res.status(200).json({
      success: true,
      message: 'Response submitted successfully',
      data: populatedSubmission
    });
  } catch (error) {
    console.error('Error in submission response:', error);
    next(error);
  }
};

/**
 * Validate submission data without creating a submission
 * @route POST /api/submissions/validate
 * @access Private
 */
exports.validateSubmission = async (req, res, next) => {
  try {
    const { title, description, project, group, milestone } = req.body;
    const results = {
      valid: true,
      fields: {},
      permissions: {},
      entities: {}
    };
    
    console.log('Validating submission data:', {
      user: {
        id: req.user.id,
        role: req.user.role
      },
      data: {
        title: title ? (title.length > 30 ? `${title.substring(0, 30)}...` : title) : null,
        description: description ? 'Present' : null,
        project,
        group,
        milestone: milestone || null
      }
    });

    // Check basic field validity
    results.fields.title = !!title;
    if (!title) {
      results.valid = false;
      results.fields.titleError = 'Title is required';
    }
    
    results.fields.project = !!project;
    if (!project) {
      results.valid = false;
      results.fields.projectError = 'Project is required';
    }
    
    results.fields.group = !!group;
    if (!group) {
      results.valid = false;
      results.fields.groupError = 'Group is required';
    }
    
    // Check if entities exist
    if (project) {
      try {
        const projectExists = await Project.findById(project);
        results.entities.projectExists = !!projectExists;
        results.entities.projectDetails = projectExists ? {
          id: projectExists._id,
          title: projectExists.title
        } : null;
        
        if (!projectExists) {
          results.valid = false;
          results.entities.projectError = 'Project not found';
        }
      } catch (err) {
        results.valid = false;
        results.entities.projectError = `Error checking project: ${err.message}`;
        results.entities.projectExists = false;
      }
    }
    
    if (group) {
      try {
        const groupExists = await Group.findById(group).populate('project');
        results.entities.groupExists = !!groupExists;
        results.entities.groupDetails = groupExists ? {
          id: groupExists._id,
          name: groupExists.name,
          hasProject: !!groupExists.project,
          projectId: groupExists.project ? groupExists.project._id : null
        } : null;
        
        if (!groupExists) {
          results.valid = false;
          results.entities.groupError = 'Group not found';
        } else if (project && groupExists.project && groupExists.project._id.toString() !== project.toString()) {
          results.valid = false;
          results.entities.projectGroupMismatch = {
            providedProject: project,
            groupProject: groupExists.project._id.toString()
          };
        }
        
        // Check permissions for this group
        if (groupExists) {
          const isGroupMember = groupExists.students.some(studentId => studentId.toString() === req.user.id);
          const isGuideOfGroup = groupExists.guide && groupExists.guide.toString() === req.user.id;
          const isCoordinator = req.user.role === 'coordinator';
          
          results.permissions.isGroupMember = isGroupMember;
          results.permissions.isGuideOfGroup = isGuideOfGroup;
          results.permissions.isCoordinator = isCoordinator;
          results.permissions.canCreateSubmission = isGroupMember || isGuideOfGroup || isCoordinator;
          
          if (!isGroupMember && !isGuideOfGroup && !isCoordinator) {
            results.valid = false;
            results.permissions.error = 'You are not authorized to create submissions for this group';
          }
        }
      } catch (err) {
        results.valid = false;
        results.entities.groupError = `Error checking group: ${err.message}`;
        results.entities.groupExists = false;
      }
    }
    
    res.status(200).json({
      success: true,
      valid: results.valid,
      results
    });
  } catch (error) {
    console.error('Error validating submission data:', error);
    next(error);
  }
};

/**
 * Submit feedback for a submission
 * @route POST /api/submissions/:id/feedback
 * @access Private (Guide/Coordinator)
 */
exports.submitFeedback = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { feedback, status, attachments } = req.body;
    
    console.log('Received feedback submission:', { 
      submissionId: id, 
      status,
      feedback: feedback ? 'Present' : 'None',
      attachments: attachments ? `${attachments.length} files` : 'None'
    });
    
    // Find the submission with its group
    const submission = await Submission.findById(id)
      .populate({
        path: 'group',
        select: 'name students'
      });
      
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }
    
    console.log('Submission found:', { 
      title: submission.title,
      groupId: submission.group?._id,
      guideId: submission.group?.guide
    });
    
    // Record feedback
    submission.feedback = {
      content: feedback || '',
      providedBy: req.user.id,
      dateProvided: Date.now(),
      attachments: attachments || []
    };
    
    // Update submission status
      submission.status = status;
    
    // Check user role and update appropriate verification
    if (req.user.role === 'guide' && submission.requireGuideVerification) {
      submission.guideVerification = {
        status: status === 'approved' ? 'approved' : status === 'changes_requested' ? 'rejected' : 'pending',
        verifiedBy: req.user.id,
        verifiedAt: new Date(),
        feedback: feedback || ''
      };
    } else if (req.user.role === 'coordinator') {
      submission.coordinatorVerification = {
        status: status === 'approved' ? 'approved' : status === 'changes_requested' ? 'rejected' : 'pending',
        verifiedBy: req.user.id,
        verifiedAt: new Date(),
        feedback: feedback || '',
        attachments: attachments || []
      };
    }
    
    await submission.save();
    console.log('Feedback saved successfully');
    
    // Populate the feedback provider info before returning
    await submission.populate('feedback.providedBy', 'name email');
    
    // Notify students in the group about the feedback
    const students = submission.group.students || [];
    
    if (students.length > 0) {
      try {
        await Notification.notifyMany(
          students.map(student => student._id),
          {
            type: status === 'approved' ? 'submission_approved' : 'submission_rejected',
            title: status === 'approved' ? 'Submission Approved' : 'Changes Requested',
            message: status === 'approved' 
              ? `Your submission "${submission.title}" has been approved` 
              : `Your guide has requested changes for submission "${submission.title}"`,
            sender: req.user.id,
            link: `/submissions/${submission._id}`,
            relatedResource: {
              type: 'submission',
              id: submission._id
            }
          }
        );
        console.log('Student notifications created');
      } catch (notificationError) {
        console.error('Failed to create student notifications:', notificationError);
        // Continue execution even if notification fails
      }
    }
    
    res.status(200).json({
      success: true,
      message: 'Feedback submitted successfully',
      data: submission
    });
  } catch (error) {
    console.error('Error in submission feedback:', error);
    next(error);
  }
};

/**
 * Fix incorrect submission submitters
 * @route POST /api/submissions/fix-submitters
 * @access Private (Coordinator only)
 */
exports.fixSubmissionSubmitters = async (req, res, next) => {
  try {
    // Only allow coordinators to run this fix
    if (req.user.role !== 'coordinator') {
      return res.status(403).json({
        success: false,
        message: 'Only coordinators can perform this operation'
      });
    }
    
    console.log('Starting to fix incorrect submission submitters');
    
    // Get all submissions
    const submissions = await Submission.find()
      .populate({
        path: 'group',
        populate: {
          path: 'students guide'
        }
      });
    
    let fixed = 0;
    let skipped = 0;
    
    for (const submission of submissions) {
      // Skip if no group data
      if (!submission.group) {
        console.log(`Skipping submission ${submission._id}: No group data`);
        skipped++;
        continue;
      }
      
      // Check if submitter is a guide
      const submitterId = submission.submittedBy.toString();
      const guideId = submission.group.guide ? submission.group.guide._id.toString() : null;
      
      if (guideId && submitterId === guideId) {
        // Submission was created by a guide - need to fix
        // Use the first student in the group as the submitter
        if (submission.group.students && submission.group.students.length > 0) {
          const newSubmitter = submission.group.students[0]._id;
          console.log(`Fixing submission ${submission._id}: Changing submitter from guide ${guideId} to student ${newSubmitter}`);
          
          // Update the submission
          submission.submittedBy = newSubmitter;
          await submission.save();
          fixed++;
        } else {
          console.log(`Skipping submission ${submission._id}: No students in group`);
          skipped++;
        }
      } else {
        console.log(`Skipping submission ${submission._id}: Submitter is not a guide`);
        skipped++;
      }
    }
    
    return res.status(200).json({
      success: true,
      message: `Fixed ${fixed} submissions, skipped ${skipped} submissions`,
      data: { fixed, skipped }
    });
  } catch (error) {
    console.error('Error fixing submission submitters:', error);
    next(error);
  }
};

/**
 * Get submissions requiring guide verification
 * @route GET /api/submissions/pending-verification
 * @access Private (Guide only)
 */
exports.getPendingVerificationSubmissions = async (req, res, next) => {
  try {
    console.log('Guide requesting pending verification submissions');
    
    // Find all groups where the user is a guide
    const groups = await Group.find({ guide: req.user.id }).select('_id');
    const groupIds = groups.map(group => group._id);
    
    if (groupIds.length === 0) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: []
      });
    }
    
    // Find submissions that require guide verification
    const submissions = await Submission.find({
      group: { $in: groupIds },
      requireGuideVerification: true,
      'guideVerification.status': 'pending'
    })
    .populate('project', 'title')
    .populate({
      path: 'group',
      select: 'name students',
      populate: {
        path: 'students',
        select: 'name email'
      }
    })
    .populate('submittedBy', 'name email')
    .populate('studentResponse.submittedBy', 'name email')
    .sort({ updatedAt: -1 });
    
    console.log(`Found ${submissions.length} submissions requiring verification`);
    
    return res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions
    });
  } catch (error) {
    console.error('Error fetching pending verification submissions:', error);
    next(error);
  }
};

/**
 * Verify a submission as a guide
 * @route POST /api/submissions/:id/verify
 * @access Private (Guide only)
 */
exports.verifySubmission = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, feedback } = req.body;
    
    console.log(`Guide verifying submission ${id} with status: ${status}`);
    
    // Find the submission
    const submission = await Submission.findById(id)
      .populate({
        path: 'group',
        select: 'name guide students',
        populate: {
          path: 'students',
          select: 'name email'
        }
      });
    
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }
    
    // Check if submission requires guide verification
    if (!submission.requireGuideVerification) {
      return res.status(400).json({
        success: false,
        message: 'This submission does not require guide verification'
      });
    }
    
    // Check if the user is the guide for this group
    if (!submission.group || !submission.group.guide || 
        submission.group.guide.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not the guide for this group'
      });
    }
    
    // Update verification status
    submission.guideVerification = {
      status,
      verifiedBy: req.user.id,
      verifiedAt: new Date(),
      feedback: feedback || ''
    };
    
    // Update main status based on verification result
    if (status === 'approved') {
      submission.status = 'guide_approved';
    } else {
      submission.status = 'guide_rejected';
    }
    
    await submission.save();
    console.log(`Submission ${id} verification updated to ${status}`);
    
    // Populate the updated submission
    await submission.populate('guideVerification.verifiedBy', 'name email');
    
    // Notify the students
    if (submission.group && submission.group.students) {
      try {
        const notificationType = status === 'approved' ? 'submission_approved' : 'submission_rejected';
        const notificationTitle = status === 'approved' ? 'Submission Approved by Guide' : 'Submission Rejected by Guide';
        const notificationMessage = status === 'approved' 
          ? `Your guide has approved submission "${submission.title}"` 
          : `Your guide has rejected submission "${submission.title}". Please review their feedback.`;
        
        await Notification.notifyMany(
          submission.group.students.map(student => student._id),
          {
            type: notificationType,
            title: notificationTitle,
            message: notificationMessage,
            sender: req.user.id,
            link: `/submissions/${submission._id}`,
            relatedResource: {
              type: 'submission',
              id: submission._id
            }
          }
        );
        console.log('Students notified about verification result');
      } catch (notificationError) {
        console.error('Failed to notify students:', notificationError);
      }
    }
    
    // Notify the coordinator (find project coordinator)
    try {
      const project = await Project.findById(submission.project).populate('coordinator');
      
      if (project && project.coordinator) {
        await Notification.create({
          recipient: project.coordinator._id,
          type: 'submission_verified',
          title: `Guide ${status === 'approved' ? 'Approved' : 'Rejected'} Submission`,
          message: `Guide has ${status === 'approved' ? 'approved' : 'rejected'} submission "${submission.title}" for group "${submission.group.name}"`,
          sender: req.user.id,
          link: `/submissions/${submission._id}`,
          relatedResource: {
            type: 'submission',
            id: submission._id
          }
        });
        console.log('Coordinator notified about verification result');
      }
    } catch (notificationError) {
      console.error('Failed to notify coordinator:', notificationError);
    }
    
    return res.status(200).json({
      success: true,
      message: `Submission verification ${status === 'approved' ? 'approved' : 'rejected'} successfully`,
      data: submission
    });
  } catch (error) {
    console.error('Error verifying submission:', error);
    next(error);
  }
}; 