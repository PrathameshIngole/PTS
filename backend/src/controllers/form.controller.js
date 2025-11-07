const Form = require('../models/Form');
const FormResponse = require('../models/FormResponse');
const User = require('../models/User');
const Group = require('../models/Group');
const Project = require('../models/Project');
const Notification = require('../models/Notification');
const asyncHandler = require('../middleware/async');
const ErrorResponse = require('../utils/errorResponse');
const mongoose = require('mongoose');

/**
 * @desc    Create a new form
 * @route   POST /api/forms
 * @access  Private (Coordinator only)
 */
exports.createForm = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    return next(new ErrorResponse('User not authenticated', 401));
  }
  
  const userId = req.user.id || req.user._id;
  if (!userId) {
    return next(new ErrorResponse('User ID not found', 401));
  }
  
  req.body.createdBy = userId;
  
  // Check if user is a coordinator
  if (req.user.role !== 'coordinator') {
    return next(new ErrorResponse('Only coordinators can create forms', 403));
  }
  
  const form = await Form.create(req.body);
  
  res.status(201).json({
    success: true,
    data: form
  });
});

/**
 * @desc    Get all forms
 * @route   GET /api/forms
 * @access  Private (Coordinator only)
 */
exports.getForms = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    return next(new ErrorResponse('User not authenticated', 401));
  }
  
  const userId = req.user.id || req.user._id;
  if (!userId) {
    return next(new ErrorResponse('User ID not found', 401));
  }
  
  if (req.user.role !== 'coordinator') {
    return next(new ErrorResponse('Only coordinators can view all forms', 403));
  }
  
  const forms = await Form.find({ createdBy: userId });
  
  res.status(200).json({
    success: true,
    count: forms.length,
    data: forms
  });
});

/**
 * @desc    Get a single form
 * @route   GET /api/forms/:id
 * @access  Private (Coordinator, Students for active forms)
 */
exports.getForm = asyncHandler(async (req, res, next) => {
  const form = await Form.findById(req.params.id);
  
  if (!form) {
    return next(new ErrorResponse(`Form not found with id of ${req.params.id}`, 404));
  }
  
  // Check if user is authorized to access this form
  if (req.user.role !== 'coordinator' && form.status !== 'active') {
    return next(new ErrorResponse('Not authorized to access this form', 403));
  }
  
  res.status(200).json({
    success: true,
    data: form
  });
});

/**
 * @desc    Update form
 * @route   PUT /api/forms/:id
 * @access  Private (Coordinator only)
 */
exports.updateForm = asyncHandler(async (req, res, next) => {
  let form = await Form.findById(req.params.id);
  
  if (!form) {
    return next(new ErrorResponse(`Form not found with id of ${req.params.id}`, 404));
  }
  
  // Make sure user is form creator
  if (form.createdBy.toString() !== req.user.id) {
    return next(new ErrorResponse('Not authorized to update this form', 403));
  }
  
  form = await Form.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });
  
  res.status(200).json({
    success: true,
    data: form
  });
});

/**
 * @desc    Delete form
 * @route   DELETE /api/forms/:id
 * @access  Private (Coordinator only)
 */
exports.deleteForm = asyncHandler(async (req, res, next) => {
  const form = await Form.findById(req.params.id);
  
  if (!form) {
    return next(new ErrorResponse(`Form not found with id of ${req.params.id}`, 404));
  }
  
  // Make sure user is form creator
  if (form.createdBy.toString() !== req.user.id) {
    return next(new ErrorResponse('Not authorized to delete this form', 403));
  }
  
  // Delete the form using findByIdAndDelete instead of remove()
  await Form.findByIdAndDelete(req.params.id);
  
  // Also delete all responses associated with this form
  await FormResponse.deleteMany({ form: req.params.id });
  
  res.status(200).json({
    success: true,
    data: {}
  });
});

/**
 * @desc    Submit a form response
 * @route   POST /api/forms/:id/responses
 * @access  Private (Students only)
 */
exports.submitFormResponse = asyncHandler(async (req, res, next) => {
  const formId = req.params.id;
  
  // Find the form
  const form = await Form.findById(formId);
  if (!form) {
    return next(new ErrorResponse(`Form not found with id of ${formId}`, 404));
  }
  
  // Validate responses match form fields
  const responses = req.body.responses || [];
  
  // Check if user is a student
  if (req.user.role !== 'student') {
    return next(new ErrorResponse('Only students can submit form responses', 403));
  }
  
  // Get team members from request body
  const teamMembers = req.body.students?.filter(s => !s.isGroupLeader) || [];
  
  // Extract and add the teamMembers to the responses array
  if (teamMembers.length > 0) {
    console.log('Team members being added:', teamMembers);
    
    // Create or update the teamMembers field in the responses array
    const teamMembersIndex = responses.findIndex(r => r.fieldName === 'teamMembers');
    if (teamMembersIndex >= 0) {
      responses[teamMembersIndex].value = teamMembers;
    } else {
      responses.push({
        fieldName: 'teamMembers',
        value: teamMembers
      });
    }
  }
  
  // Extract studentYear if it exists in the responses
  const studentYearResponse = responses.find(r => r.fieldName === 'studentYear');
  const studentYear = studentYearResponse ? studentYearResponse.value : null;
  
  // Create the form response
  const formResponse = await FormResponse.create({
    form: formId,
    student: req.user.id,
    studentName: req.user.name,
    responses,
    preferredDomain: req.body.preferredDomain || 
      (responses.find(r => r.fieldName === 'preferredDomain')?.value),
    projectName: req.body.projectName || 
      (responses.find(r => r.fieldName === 'projectName')?.value),
    isGroupLeader: true, // Always set to true for the student submitting the form
    studentYear: studentYear || req.body.studentYear, // Save the student year
    submissionDate: new Date()
  });
    
  res.status(201).json({
    success: true,
    data: formResponse
  });
});

/**
 * @desc    Get form responses
 * @route   GET /api/forms/:id/responses
 * @access  Private (Coordinator only)
 */
exports.getFormResponses = asyncHandler(async (req, res, next) => {
  const form = await Form.findById(req.params.id);
  
  if (!form) {
    return next(new ErrorResponse(`Form not found with id of ${req.params.id}`, 404));
  }
  
  // Check if user is authorized to view responses
  if (req.user.role !== 'coordinator' || form.createdBy.toString() !== req.user.id) {
    return next(new ErrorResponse('Not authorized to view form responses', 403));
  }
  
  // Get all responses for this form with student data
  const responses = await FormResponse.find({ form: req.params.id })
    .populate('student', 'name email department rollNumber')
    .sort({ createdAt: -1 });

  // Log the response count for debugging
  console.log(`Found ${responses.length} responses for form ${form.title}`);
  
  // If no responses found, return early with empty array
  if (responses.length === 0) {
    return res.status(200).json({
      success: true,
      count: 0,
      data: []
    });
  }

  // For each group leader response, find and attach team members
  const processedResponses = [];
  
  // First, find all group leader responses
  const leaderResponses = responses.filter(response => response.isGroupLeader);
  
  for (const leaderResponse of leaderResponses) {
    // Process the response to include more detailed information
    const processedResponse = leaderResponse.toObject();
    
    // Find team members from the responses array
    const teamMembersField = processedResponse.responses.find(r => r.fieldName === 'teamMembers');
    let teamMembers = [];
    
    if (teamMembersField && teamMembersField.value) {
      // Parse team members from the response (handle string or array)
      if (typeof teamMembersField.value === 'string') {
        try {
          teamMembers = JSON.parse(teamMembersField.value);
        } catch (err) {
          console.error('Error parsing team members:', err);
        }
      } else if (Array.isArray(teamMembersField.value)) {
        teamMembers = teamMembersField.value;
      }
    }
    
    // Add parsed team members for clarity
    processedResponse.parsedTeamMembers = teamMembers;
    processedResponses.push(processedResponse);
  }
  
  // Add any non-leader responses that aren't part of a team
  const nonLeaderResponses = responses.filter(response => !response.isGroupLeader && !response.groupResponseId);
  processedResponses.push(...nonLeaderResponses.map(r => r.toObject()));
  
  res.status(200).json({
    success: true,
    count: processedResponses.length,
    data: processedResponses
  });
});

/**
 * @desc    Get student's form response
 * @route   GET /api/forms/:id/responses/me
 * @access  Private (Students)
 */
exports.getMyFormResponse = asyncHandler(async (req, res, next) => {
  const form = await Form.findById(req.params.id);
  
  if (!form) {
    return next(new ErrorResponse(`Form not found with id of ${req.params.id}`, 404));
  }
  
  // First, look for a direct response where the student is the submitter
  let response = await FormResponse.findOne({
    form: req.params.id,
    student: req.user.id
  });
  
  if (response) {
    // Direct response found
    return res.status(200).json({
      success: true,
      data: response
    });
  }
  
  // If no direct response, check if included in team member list by a leader
  // Find responses where the student's email is in the team members array
  const teamMemberResponses = await FormResponse.find({
    form: req.params.id,
    isGroupLeader: true, // Look for leader submissions
    'responses.fieldName': 'teamMembers', // Responses contain teamMembers field
  });
  
  // Check if student email is in any of the teamMembers arrays
  let foundInTeam = false;
  let groupResponse = null;
  
  for (const resp of teamMemberResponses) {
    // Find the teamMembers response
    const teamMembersResponse = resp.responses.find(r => r.fieldName === 'teamMembers');
    
    if (teamMembersResponse && teamMembersResponse.value) {
      // Parse the team members array if it's a string
      let teamMembers = teamMembersResponse.value;
      if (typeof teamMembers === 'string') {
        try {
          teamMembers = JSON.parse(teamMembers);
        } catch (e) {
          console.error('Error parsing teamMembers:', e);
          continue;
        }
      }
      
      // Check if current user's email is in the team members
      if (Array.isArray(teamMembers)) {
        const found = teamMembers.some(member => 
          (typeof member === 'object' && member.email === req.user.email) ||
          (typeof member === 'string' && member === req.user.email)
        );
        
        if (found) {
          foundInTeam = true;
          groupResponse = resp;
          break;
        }
      }
    }
  }
  
  if (foundInTeam && groupResponse) {
    return res.status(200).json({
      success: true,
      data: {
        ...groupResponse._doc,
        submittedAsTeamMember: true,
        message: 'Your response was submitted by your group leader'
      }
    });
  }
  
  return next(new ErrorResponse('You have not submitted a response to this form', 404));
});

/**
 * @desc    Allocate guides to groups
 * @route   POST /api/forms/:id/allocate
 * @access  Private (Coordinator only)
 */
exports.allocateGuides = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    return next(new ErrorResponse('User not authenticated', 401));
  }
  
  const userId = req.user.id || req.user._id;
  if (!userId) {
    return next(new ErrorResponse('User ID not found', 401));
  }
  
  // Check if user is a coordinator
  if (req.user.role !== 'coordinator') {
    return next(new ErrorResponse('Only coordinators can allocate guides', 403));
  }
  
  const formId = req.params.id;
  const { department, departments, reAllocate } = req.body; 
  
  console.log('Allocate Guides Request:', { formId, body: req.body });
  
  // Find the form
  const form = await Form.findById(formId);
  if (!form) {
    return next(new ErrorResponse(`Form not found with id of ${formId}`, 404));
  }
  
  // Make sure user is form creator
  if (form.createdBy.toString() !== userId.toString()) {
    return next(new ErrorResponse('Not authorized to allocate guides for this form', 403));
  }
  
  // Find guides available for allocation
  const guideQuery = { 
    role: 'guide',
    isActive: true
  };
  
  // Handle both old (department) and new (departments) parameters
  if (departments && Array.isArray(departments) && departments.length > 0) {
    guideQuery.department = { $in: departments };
    console.log('Guide query:', guideQuery);
  } else if (department) {
    guideQuery.department = department;
  }
  
  const guides = await User.find(guideQuery)
    .select('name email specialization department');
  
  if (guides.length === 0) {
    let errorMsg = 'No guides found';
    if (departments && departments.length > 0) {
      errorMsg += ` in the selected departments (${departments.join(', ')})`;
    } else if (department) {
      errorMsg += ` in ${department} department`;
    }
    return next(new ErrorResponse(errorMsg, 404));
  }
  
  // Track the number of groups assigned to each guide
  const guideAssignments = {};
  guides.forEach(guide => {
    guideAssignments[guide._id.toString()] = {
      guide: guide,
      assignedCount: 0,
      assignedGroups: []
    };
  });
  
  // Results to track allocation outcomes
  const results = {
    success: [],
    failed: []
  };
  
  // HANDLE REALLOCATION MODE
  if (reAllocate === true) {
    // Get group leaders with projects assigned
    const leaderResponses = await FormResponse.find({
      form: formId,
      isGroupLeader: true,
      projectAssigned: { $exists: true, $ne: null }
    })
    .populate('student', 'name email department class')
    .populate('projectAssigned', 'title technologies');
    
    console.log(`Found ${leaderResponses.length} group leaders with assigned projects`);
    
    if (leaderResponses.length === 0) {
      return next(new ErrorResponse('No projects found that need guide reallocation', 404));
    }
    
    // Process each leader response
    for (const leader of leaderResponses) {
      try {
        const project = leader.projectAssigned;
        
        // Get or extract domain information
        let projectId = null;
        let projectName = "Unknown Project";
        let domain = leader.preferredDomain || "General";
        
        if (project) {
          projectId = project._id;
          projectName = project.title;
          domain = project.technologies && project.technologies.length > 0 
            ? project.technologies[0] 
            : domain;
        } else {
          // Extract project info from response if no existing project
          projectName = leader.projectName || 
            (leader.responses && leader.responses.find(r => r.fieldName === 'projectName')?.value) || 
            "Project " + Math.floor(Math.random() * 1000);
            
          const projectDescription = leader.responses && 
            leader.responses.find(r => r.fieldName === 'projectDescription')?.value || 
            `Project in ${domain}`;
            
          console.log(`No existing project for student ${leader.studentName}. Will create new project.`);
        }
        
        // Select a guide first - before creating any projects or groups
        const selectedGuide = findBestGuide(guides, guideAssignments, domain);
        
        if (!selectedGuide) {
        results.failed.push({
            student: leader.studentName,
            projectName,
            domain,
            reason: 'No available guides found'
      });
      continue;
    }
    
        // If no existing project, create a new one
        if (!projectId) {
          const projectDescription = leader.responses && 
            leader.responses.find(r => r.fieldName === 'projectDescription')?.value || 
            `Project in ${domain}`;
            
          // Create a new project
          const project = await Project.create({
            title: projectName,
            description: projectDescription,
            technologies: [domain],
            coordinator: userId,
            guide: selectedGuide._id,
            students: [leader.student._id],
            initialGroupMembers: [leader.studentName || 'Unknown Student'],
            endDate: new Date(new Date().setMonth(new Date().getMonth() + 3))
          });
          
          projectId = project._id;
          
          // Update the leader's response with new project
          await FormResponse.findByIdAndUpdate(
            leader._id,
            { projectAssigned: projectId }
          );
        }
        
        // Find existing groups or create a new one
        let groups = await Group.find({ project: projectId });
        
        if (groups.length === 0) {
          // Create a new group with the selected guide
          const newGroup = await Group.create({
            name: `${domain} Group - ${projectName}`,
            project: projectId,
            students: [leader.student._id],
            guide: selectedGuide._id, // Guide must be set here since it's required
            status: 'forming'
          });
          
          groups = [newGroup];
          
          console.log(`Created new group for project ${projectName}: ${newGroup._id}`);
        } else {
          // Update all existing groups with the new guide
          for (const group of groups) {
            group.guide = selectedGuide._id;
            await group.save();
          }
        }
        
        // For reallocation, find all students in these groups
        const studentIds = [];
        for (const group of groups) {
          if (group.students && Array.isArray(group.students)) {
            studentIds.push(...group.students);
          }
        }
        
        // Get student names for display
        const students = await User.find({ _id: { $in: studentIds } })
          .select('name');
        
        const studentNames = students.map(s => s.name).join(', ');
        
        // Also get the team members from the form response
        const teamMembersField = leader.responses && 
          leader.responses.find(r => r.fieldName === 'teamMembers');
        
        let teamMembers = [];
        if (teamMembersField && teamMembersField.value) {
          if (typeof teamMembersField.value === 'string') {
            try {
              teamMembers = JSON.parse(teamMembersField.value);
            } catch (e) {
              console.error('Error parsing teamMembers:', e);
            }
          } else if (Array.isArray(teamMembersField.value)) {
            teamMembers = teamMembersField.value;
          }
        }
        
        // Combine leader name with team member names
        let allStudentNames = leader.studentName || "";
        if (teamMembers && teamMembers.length > 0) {
          const memberNames = teamMembers.map(m => m.name);
          if (allStudentNames) {
            allStudentNames = [allStudentNames, ...memberNames].join(', ');
          } else {
            allStudentNames = memberNames.join(', ');
          }
        }
        
        // If we couldn't extract from form response, fall back to the database student list
        if (!allStudentNames || allStudentNames.trim() === '') {
          allStudentNames = studentNames;
        }
        
        // Track the guide assignment
        guideAssignments[selectedGuide._id.toString()].assignedCount++;
        guideAssignments[selectedGuide._id.toString()].assignedGroups.push({
          groupId: groups[0]._id,
          projectName,
          students: allStudentNames  // Include student names (not IDs)
        });
        
        // Update all form responses for this project
        await FormResponse.updateMany(
          { projectAssigned: projectId },
          { 
            guideAssigned: selectedGuide._id,
            // Make sure all responses have the correct group ID
            groupAssigned: groups[0]._id 
          }
        );
        
        // For reallocation mode, fix the missing guide assignment in project
        if (projectId) {
          // Update the existing project with the guide
          await Project.findByIdAndUpdate(
            projectId,
            { 
              guide: selectedGuide._id,
              students: studentIds,
              initialGroupMembers: allStudentNames.split(', ').filter(name => name.trim() !== '')
            }
          );
        }
        
        // After processing all team members and before creating the group, update the project with all students
        await Project.findByIdAndUpdate(
          projectId,
          { 
            students: studentIds,
            initialGroupMembers: allStudentNames.split(', ').filter(name => name.trim() !== '')
          }
        );
        
        // Add to success results
        results.success.push({
          projectName,
          domain,
          guide: selectedGuide.name,
          students: allStudentNames,
          student: allStudentNames,
          project: projectName,
          group: groups[0].name || `${domain} Group`
        });
        
      } catch (err) {
        console.error('Error during guide reallocation:', err);
        results.failed.push({
          student: leader.studentName,
          reason: `Error during reallocation: ${err.message}`
        });
      }
    }
  }
  // HANDLE INITIAL ALLOCATION
  else {
    // Get unassigned group leader responses with more detailed logging
    console.log('Checking for unassigned group leaders or regular responses...');
    
    // When looking for responses to allocate guides to, consider the form's studentYear if it's set
    const query = {
      form: formId,
      groupAssigned: null, // Only consider unassigned responses
      groupCreated: { $ne: true }, // Exclude responses where a group has already been created
    };

    // If the form has a student year specified, add it to the query
    if (form && form.studentYear) {
      // Find responses with matching student year
      // The student's year might be in different places depending on the response format
      query.$or = [
        { 'responses.fieldName': 'studentYear', 'responses.value': form.studentYear },
        { studentYear: form.studentYear }
      ];
      
      console.log(`Filtering responses by student year: ${form.studentYear}`);
    }
    
    // First try to get unassigned responses with isGroupLeader flag
    let leaderResponses = await FormResponse.find(query)
      .populate('student', 'name email department class');
    
    console.log(`Found ${leaderResponses.length} responses with isGroupLeader=true`);
    
    // If no group leaders found, try getting any unassigned responses
    if (leaderResponses.length === 0) {
      console.log('No group leaders found, trying to get any unassigned responses');
      
      leaderResponses = await FormResponse.find({
        form: formId,
        $and: [
          {
            $or: [
              { projectAssigned: { $exists: false } },
              { projectAssigned: null }
            ]
          },
          {
            $or: [
              { groupAssigned: { $exists: false } },
              { groupAssigned: null }
            ]
          }
        ]
      })
      .populate('student', 'name email department class');
      
      console.log(`Found ${leaderResponses.length} regular unassigned responses`);
      
      // Mark these responses as group leaders since we'll treat them as such
      for (const resp of leaderResponses) {
        resp.isGroupLeader = true;
      }
    }
    
    // Get all responses for debugging
    console.log('Fetching all responses for this form for debugging');
    const allResponses = await FormResponse.find({ form: formId });
    console.log(`Total responses for this form: ${allResponses.length}`);
    console.log('Response flags:', allResponses.map(r => ({
      id: r._id,
      studentName: r.studentName,
      isGroupLeader: r.isGroupLeader,
      hasProject: !!r.projectAssigned,
      hasGroup: !!r.groupAssigned
    })));
    
    // FIX BROKEN FORM RESPONSES - Clean up any responses that have null values for projectAssigned/groupAssigned
    console.log('Cleaning up form responses with null project/group values...');
    
    const updateResult = await FormResponse.updateMany(
      { 
        form: formId,
        $or: [
          { projectAssigned: null },
          { groupAssigned: null }
        ]
      },
      { 
        $unset: { 
          projectAssigned: "", 
          groupAssigned: "" 
        } 
      }
    );
    
    console.log(`Updated ${updateResult.modifiedCount} responses to remove null project/group values`);
    
    // Try fetching unassigned responses again after cleanup
    leaderResponses = await FormResponse.find(query);
    
    console.log(`After cleanup: Found ${leaderResponses.length} responses with isGroupLeader=true`);
    
    if (leaderResponses.length === 0) {
      leaderResponses = await FormResponse.find({
        form: formId,
        projectAssigned: { $exists: false },
        groupAssigned: { $exists: false }
      })
      .populate('student', 'name email department class');
      
      console.log(`After cleanup: Found ${leaderResponses.length} regular unassigned responses`);
      
      // Mark these responses as group leaders
      for (const resp of leaderResponses) {
        resp.isGroupLeader = true;
      }
    }
    
    if (leaderResponses.length === 0) {
      return next(new ErrorResponse('No unassigned group leaders or responses found', 404));
    }
    
    // Group responses by project name and domain to ensure team members go together
    const projectGroups = {};
    
    leaderResponses.forEach(response => {
      // Extract key data
      const projectName = response.projectName || 
        (response.responses && response.responses.find(r => r.fieldName === 'projectName')?.value);
      
      const preferredDomain = response.preferredDomain || 
        (response.responses && response.responses.find(r => r.fieldName === 'preferredDomain')?.value);
      
      if (!projectName || !preferredDomain) return;
      
      // Create a unique key for this project
      const projectKey = `${projectName.trim()}-${preferredDomain.trim()}`;
      
      if (!projectGroups[projectKey]) {
        projectGroups[projectKey] = {
          leader: response,
          domain: preferredDomain,
          projectName: projectName
        };
      }
    });
    
    // Process each project group
    for (const projectKey in projectGroups) {
      const { leader, domain, projectName } = projectGroups[projectKey];
      
      try {
        // Select a guide for this project first
        const selectedGuide = findBestGuide(guides, guideAssignments, domain);
        
        if (!selectedGuide) {
          results.failed.push({
            student: leader.studentName,
            projectName,
            domain,
            reason: 'No available guides found'
          });
          continue;
        }
        
        // Extract project description
        const projectDescription = leader.responses && 
          leader.responses.find(r => r.fieldName === 'projectDescription')?.value || 
          `Project in ${domain}`;
        
        // Create a new project
        const project = await Project.create({
          title: projectName,
          description: projectDescription,
          technologies: [domain],
          coordinator: userId,
          guide: selectedGuide._id,
          students: [leader.student._id],
          initialGroupMembers: [leader.studentName || 'Unknown Leader'],
          endDate: new Date(new Date().setMonth(new Date().getMonth() + 3))
        });
        
        // Find all team members from the leader's response
        const teamMembersField = leader.responses && 
          leader.responses.find(r => r.fieldName === 'teamMembers');
        
        let teamMembers = [];
        if (teamMembersField && teamMembersField.value) {
          if (typeof teamMembersField.value === 'string') {
            try {
              teamMembers = JSON.parse(teamMembersField.value);
            } catch (e) {
              console.error('Error parsing teamMembers:', e);
            }
          } else if (Array.isArray(teamMembersField.value)) {
            teamMembers = teamMembersField.value;
          }
        }
        
        // Get or create student users for all team members
        const studentIds = [leader.student._id];
        const studentNames = [leader.studentName || 'Unknown Leader'];
        
        // Process additional team members if they exist
        for (const member of teamMembers) {
          if (!member.email) continue;
          
          // Try to find existing user
          let studentUser = await User.findOne({ email: member.email });
          
          // Create user if doesn't exist
          if (!studentUser) {
            studentUser = await User.create({
              name: member.name || 'Unknown Student',
              email: member.email,
              password: 'tempPassword123', // Should be changed using password reset
              role: 'student',
              department: leader.student.department || 'Not Specified',
              class: leader.student.class || 1
            });
          }
          
          studentIds.push(studentUser._id);
          studentNames.push(member.name || 'Unknown Student');
        }
        
        // Create a group with the guide already selected
        const group = await Group.create({
          name: `${domain} Group - ${projectName}`,
          project: project._id,
          students: studentIds,
          guide: selectedGuide._id, // Guide is required, set it here
          status: 'forming'
        });
        
        // Update the leader's response
        await FormResponse.findByIdAndUpdate(
          leader._id,
          {
            projectAssigned: project._id,
            groupAssigned: group._id,
            guideAssigned: selectedGuide._id
          }
        );
        
        // Update team member responses if they exist
        for (const member of teamMembers) {
          if (!member.email) continue;
          
          const memberUser = await User.findOne({ email: member.email });
          if (!memberUser) continue;
          
          // Find any form responses by this team member
          await FormResponse.updateMany(
            { 
              form: formId,
              student: memberUser._id
            },
            {
              projectAssigned: project._id,
              groupAssigned: group._id,
              guideAssigned: selectedGuide._id
            }
          );
        }
        
        // Track the guide assignment
        guideAssignments[selectedGuide._id.toString()].assignedCount++;
        guideAssignments[selectedGuide._id.toString()].assignedGroups.push({
          groupId: group._id,
          projectName
        });
        
        // After processing all team members and before creating the group, update the project with all students
        await Project.findByIdAndUpdate(
          project._id,
          { 
            students: studentIds,
            initialGroupMembers: studentNames.filter(name => name.trim() !== '')
          }
        );
        
        // Add to success results
        results.success.push({
          projectName,
          domain,
          guide: selectedGuide.name,
          students: studentNames.join(', '),
          student: studentNames.join(', '),
          project: projectName,
          group: group.name
        });
        
      } catch (err) {
        console.error('Error during guide allocation:', err);
        results.failed.push({
          student: leader.studentName,
          projectName,
          domain,
          reason: `Error creating project/group: ${err.message}`
        });
      }
    }
  }
  
  // Return the results
  // Consolidate results by project, guide pair
  const consolidatedResults = {
    success: [],
    failed: results.failed
  };

  // Group successful allocations by project name only (not by guide)
  const projectMap = {};

  console.log("Original success results:", JSON.stringify(results.success, null, 2));

  results.success.forEach(result => {
    const key = `${result.project}`; // Use just the project name as the key
    
    if (!projectMap[key]) {
      projectMap[key] = {
        projectName: result.projectName,
        domain: result.domain,
        guide: result.guide,
        students: [],
        project: result.project,
        group: result.group
      };
    }
    
    // Add student to the list if not already included
    const studentName = result.student || result.students;
    if (studentName && !projectMap[key].students.includes(studentName)) {
      projectMap[key].students.push(studentName);
    }
  });

  console.log("Project map:", JSON.stringify(projectMap, null, 2));

  // Convert map to array
  for (const key in projectMap) {
    consolidatedResults.success.push({
      ...projectMap[key],
      students: projectMap[key].students.join(', '),
      student: projectMap[key].students.join(', ')
    });
  }

  console.log("Consolidated results:", JSON.stringify(consolidatedResults, null, 2));

  // Get the total count for display - calculate based on available data
  let totalProcessed = 0;
  if (reAllocate === true) {
    totalProcessed = results.success.length + results.failed.length;
  } else if (typeof projectGroups !== 'undefined' && projectGroups) {
    totalProcessed = Object.keys(projectGroups).length;
  } else {
    // leaderResponses might be undefined in some scopes
    totalProcessed = results.success.length + results.failed.length;
  }
  
  res.status(200).json({
    success: true,
    data: {
      totalProcessed: totalProcessed,
      successCount: results.success.length,
      failedCount: results.failed.length,
      guideAssignments: Object.values(guideAssignments)
        .filter(g => g.assignedCount > 0)
        .map(g => ({
          guide: g.guide.name,
          email: g.guide.email,
          assignedCount: g.assignedCount,
          groups: g.assignedGroups
        })),
      results: consolidatedResults
    }
  });
});

// Helper function to find the best guide based on specialization and workload
function findBestGuide(guides, guideAssignments, domain) {
  console.log(`Finding best guide for domain: ${domain}`);
  
  // Log all available guides with their specializations for debugging
  guides.forEach(guide => {
    const specs = Array.isArray(guide.specialization) ? guide.specialization.join(', ') : 
                 (guide.specialization || 'No specialization');
    console.log(`Guide ${guide.name} has specialization: ${specs}`);
  });
  
  // Find guides with matching specialization
  const matchingGuides = guides.filter(guide => {
    // Handle both array and string specializations for backward compatibility
    const specializations = Array.isArray(guide.specialization) ? 
      guide.specialization : 
      (guide.specialization ? [guide.specialization] : []);
    
    // Do case-insensitive domain matching
    const hasMatchingSpecialization = specializations.some(spec => {
      if (!spec) return false;
      
      const specLower = spec.toLowerCase();
      const domainLower = domain.toLowerCase();
      return specLower.includes(domainLower) || domainLower.includes(specLower);
    });
    
    if (hasMatchingSpecialization) {
      console.log(`Guide ${guide.name} matched with domain ${domain}`);
    }
    
    return hasMatchingSpecialization;
  });
  
  console.log(`Found ${matchingGuides.length} guides with matching specialization for ${domain}`);
  
  // Try to find a matching guide with fewer than 4 assigned groups
  for (const guide of matchingGuides) {
    const guideId = guide._id.toString();
    if (guideAssignments[guideId].assignedCount < 4) {
      console.log(`Selected guide ${guide.name} with matching specialization and capacity (${guideAssignments[guideId].assignedCount}/4)`);
      return guide;
    }
  }
  
  console.log(`No guides with matching specialization and capacity found for ${domain}`);
  
  // If no matching guide found with capacity, try any guide with capacity
  for (const guideId in guideAssignments) {
    if (guideAssignments[guideId].assignedCount < 4) {
      console.log(`Selected guide ${guideAssignments[guideId].guide.name} based on capacity (${guideAssignments[guideId].assignedCount}/4) - no matching specialization`);
      return guideAssignments[guideId].guide;
    }
  }
  
  console.log(`All guides have 4+ assignments, selecting best match from domain or any guide`);
  
  // If all guides have 4+ groups, return the first matching guide or any guide
  return matchingGuides.length > 0 ? 
    matchingGuides[0] : 
    (guides.length > 0 ? guides[0] : null);
}

/**
 * @desc    Create default student application form
 * @route   POST /api/forms/default
 * @access  Private (Coordinator only)
 */
exports.createDefaultForm = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    return next(new ErrorResponse('User not authenticated', 401));
  }
  
  const userId = req.user.id || req.user._id;
  if (!userId) {
    return next(new ErrorResponse('User ID not found', 401));
  }
  
  // Check if user is a coordinator
  if (req.user.role !== 'coordinator') {
    return next(new ErrorResponse('Only coordinators can create forms', 403));
  }
  
  // Check if user already has a default form
  const existingForm = await Form.findOne({
    createdBy: userId,
    title: 'Student Project Application'
  });
  
  if (existingForm) {
    return next(new ErrorResponse('You already have a default student application form', 400));
  }
  
  // Get the student year from the request body if provided
  const studentYear = req.body.studentYear;
  
  // Build title with year information if provided
  let formTitle = 'Student Project Application';
  if (studentYear) {
    formTitle = `${studentYear}${getOrdinalSuffix(studentYear)} Year Student Project Application`;
  }
  
  // Create default form
  const defaultForm = {
    title: formTitle,
    description: 'Please fill out this application form to join a project group. Group leader should complete this form on behalf of all team members.',
    type: 'student_application',
    status: 'active',
    createdBy: userId,
    department: req.user.department || 'General',
    // Add the target student year to the form metadata
    studentYear: studentYear || undefined,
    fields: [
      {
        name: 'projectName',
        label: 'Project Name',
        type: 'text',
        required: true
      },
      {
        name: 'projectDescription',
        label: 'Brief Project Description',
        type: 'textarea',
        required: true
      },
      {
        name: 'preferredDomain',
        label: 'Preferred Domain',
        type: 'select',
        required: true,
        options: [
          { label: 'Web Development', value: 'Web Development' },
          { label: 'Cloud Computing', value: 'Cloud Computing' },
          { label: 'Mobile App Development', value: 'Mobile App Development' },
          { label: 'Machine Learning', value: 'Machine Learning' },
          { label: 'Data Science', value: 'Data Science' },
          { label: 'IoT', value: 'IoT' },
          { label: 'Cybersecurity', value: 'Cybersecurity' },
          { label: 'Game Development', value: 'Game Development' },
          { label: 'DevOps', value: 'DevOps' }
        ]
      },
      // Add student year field if a specific year was requested
      ...(studentYear ? [{
        name: 'studentYear',
        label: 'Student Year',
        type: 'select',
        required: true,
        defaultValue: studentYear,
        options: [
          { label: `${studentYear}${getOrdinalSuffix(studentYear)} Year`, value: studentYear }
        ]
      }] : [{
        name: 'studentYear',
        label: 'Student Year',
        type: 'select',
        required: true,
        options: [
          { label: '1st Year', value: '1' },
          { label: '2nd Year', value: '2' },
          { label: '3rd Year', value: '3' },
          { label: '4th Year', value: '4' }
        ]
      }]),
      {
        name: 'groupLeaderName',
        label: 'Group Leader Full Name',
        type: 'text',
        required: true
      },
      {
        name: 'groupLeaderEmail',
        label: 'Group Leader Email',
        type: 'text',
        required: true
      },
      {
        name: 'groupLeaderRollNumber',
        label: 'Group Leader Roll Number',
        type: 'text',
        required: true
      },
      {
        name: 'teamMembers',
        label: 'Team Members',
        type: 'array',
        required: true,
        arrayFields: [
          {
            name: 'name',
            label: 'Full Name',
            type: 'text',
            required: true
          },
          {
            name: 'email',
            label: 'Email',
            type: 'text',
            required: true
          },
          {
            name: 'rollNumber',
            label: 'Roll Number',
            type: 'text',
            required: true
          }
        ]
      }
    ]
  };
  
  const form = await Form.create(defaultForm);
  
  res.status(201).json({
    success: true,
    data: form
  });
});

// Helper function to get the ordinal suffix for numbers
function getOrdinalSuffix(num) {
  const number = parseInt(num);
  if (isNaN(number)) return '';
  
  if (number % 10 === 1 && number % 100 !== 11) {
    return 'st';
  } else if (number % 10 === 2 && number % 100 !== 12) {
    return 'nd';
  } else if (number % 10 === 3 && number % 100 !== 13) {
    return 'rd';
  } else {
    return 'th';
  }
}

/**
 * @desc    Get all active forms for students
 * @route   GET /api/forms/active
 * @access  Private (Students only)
 */
exports.getActiveFormsForStudents = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    return next(new ErrorResponse('User not authenticated', 401));
  }
  
  if (req.user.role !== 'student') {
    return next(new ErrorResponse('Only students can access this route', 403));
  }
  
  // Get the student's year from their profile
  const studentYear = req.user.class?.toString();
  
  // Build query for active student application forms
  const query = {
    status: 'active',
    type: 'student_application'
  };
  
  // If the student has a year defined, filter forms by year
  if (studentYear) {
    // Find forms that either:
    // 1. Match the student's year specifically, or
    // 2. Don't have a specific year requirement (available to all years)
    query.$or = [
      { studentYear: studentYear },
      { studentYear: { $exists: false } },
      { studentYear: null }
    ];
    
    console.log(`Filtering forms for student in year ${studentYear}`);
  }
  
  // Find forms that match the query
  const forms = await Form.find(query).sort({ createdAt: -1 });
  
  console.log(`Found ${forms.length} forms for student in year ${studentYear || 'unknown'}`);
  
  res.status(200).json({
    success: true,
    count: forms.length,
    data: forms
  });
});

/**
 * @desc    Search users by email for auto-suggestion
 * @route   GET /api/forms/users/search
 * @access  Private (All authenticated users)
 */
exports.searchUsers = async (req, res, next) => {
  try {
    const { email } = req.query;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email query parameter is required'
      });
    }
    
    // Find users with matching email (case-insensitive partial match)
    const users = await User.find({
      email: { $regex: email, $options: 'i' },
      role: 'student',
      isActive: true
    })
    .select('name email department class rollNumber')
    .limit(10); // Limit results to prevent large responses
    
    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove guides from groups
 * @route   POST /api/forms/:id/remove-guides
 * @access  Private (Coordinator only)
 */
exports.removeGuides = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    return next(new ErrorResponse('User not authenticated', 401));
  }
  
  const userId = req.user.id || req.user._id;
  if (!userId) {
    return next(new ErrorResponse('User ID not found', 401));
  }
  
  // Check if user is a coordinator
  if (req.user.role !== 'coordinator') {
    return next(new ErrorResponse('Only coordinators can remove guides', 403));
  }
  
  const formId = req.params.id;
  
  // Find the form
  const form = await Form.findById(formId);
  if (!form) {
    return next(new ErrorResponse(`Form not found with id of ${formId}`, 404));
  }
  
  // Make sure user is form creator
  if (form.createdBy.toString() !== userId.toString()) {
    return next(new ErrorResponse('Not authorized to remove guides for this form', 403));
  }
  
  // Update all form responses to remove project and group assignments
  const result = await FormResponse.updateMany(
    { form: formId },
    { 
      $unset: { 
        projectAssigned: "",
        groupAssigned: "",
        guideAssigned: ""
      }
    }
  );
  
  console.log(`Removed guide assignments from ${result.modifiedCount} responses`);
  
  // Return success with count of updated responses
  res.status(200).json({
    success: true,
    data: {
      message: `Guide assignments removed from ${result.modifiedCount} responses`,
      count: result.modifiedCount
    }
  });
});

/**
 * @desc    Remove guide assignments from responses
 * @route   POST /api/forms/:id/remove-guides
 * @access  Private (Coordinator only)
 */
exports.removeGuideAssignments = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    return next(new ErrorResponse('User not authenticated', 401));
  }
  
  if (req.user.role !== 'coordinator') {
    return next(new ErrorResponse('Only coordinators can remove guide assignments', 403));
  }
  
  const formId = req.params.id;
  
  // Find the form
  const form = await Form.findById(formId);
  if (!form) {
    return next(new ErrorResponse(`Form not found with id of ${formId}`, 404));
  }
  
  // Make sure user is form creator
  if (form.createdBy.toString() !== req.user.id.toString()) {
    return next(new ErrorResponse('Not authorized to modify this form', 403));
  }
  
  // Update all form responses to remove project and group assignments
  const result = await FormResponse.updateMany(
    { form: formId },
    { 
      $unset: { 
        projectAssigned: "",
        groupAssigned: "",
        guideAssigned: ""
      }
    }
  );
  
  // Return success with count of updated responses
  res.status(200).json({
    success: true,
    data: {
      message: `Guide assignments removed from ${result.modifiedCount} responses`,
      count: result.modifiedCount
    }
  });
});

/**
 * @desc    Delete a form response
 * @route   DELETE /api/forms/:id/responses/:responseId
 * @access  Private (Coordinator only)
 */
exports.deleteFormResponse = asyncHandler(async (req, res, next) => {
  const formId = req.params.id;
  const responseId = req.params.responseId;
  
  // Find the form to check authorization
  const form = await Form.findById(formId);
  if (!form) {
    return next(new ErrorResponse(`Form not found with id of ${formId}`, 404));
  }
  
  // Check if user is authorized to delete responses
  if (req.user.role !== 'coordinator' || form.createdBy.toString() !== req.user.id) {
    return next(new ErrorResponse('Not authorized to delete form responses', 403));
  }
  
  // Find the response
  const response = await FormResponse.findById(responseId);
  if (!response) {
    return next(new ErrorResponse(`Response not found with id of ${responseId}`, 404));
  }
  
  // Verify that the response belongs to the specified form
  if (response.form.toString() !== formId) {
    return next(new ErrorResponse('Response does not belong to this form', 400));
  }
  
  // If this is a group leader response, check if we need to clean up related data
  if (response.isGroupLeader) {
    // Check if this response has already been assigned to a group/project
    if (response.groupAssigned || response.projectAssigned) {
      console.log('Response has group/project assignments, checking if cleanup is needed');
      
      // Only if both exist, consider cleaning up (safety check)
      if (response.groupAssigned && response.projectAssigned) {
        const groupId = response.groupAssigned;
        const projectId = response.projectAssigned;
        
        // Count other responses with this group assignment
        const otherResponsesCount = await FormResponse.countDocuments({
          _id: { $ne: responseId },
          groupAssigned: groupId
        });
        
        // If no other responses are using this group, consider deleting it
        if (otherResponsesCount === 0) {
          console.log(`No other responses found for group ${groupId}, considering deletion`);
          
          // Check if the group has members other than this response
          const group = await Group.findById(groupId);
          if (group && (!group.students || group.students.length <= 1)) {
            console.log(`Group ${groupId} has no other students, deleting it`);
            await Group.findByIdAndDelete(groupId);
            
            // Also check if the project has other groups
            const otherGroupsCount = await Group.countDocuments({
              project: projectId
            });
            
            if (otherGroupsCount === 0) {
              console.log(`No other groups found for project ${projectId}, deleting it`);
              await Project.findByIdAndDelete(projectId);
            }
          }
        }
      }
    }
  }
  
  // Delete the response
  await FormResponse.findByIdAndDelete(responseId);
  
  res.status(200).json({
    success: true,
    data: {}
  });
});

/**
 * @desc    Get form responses by student names
 * @route   GET /api/forms/responses/by-names
 * @access  Private
 */
exports.getResponsesByNames = asyncHandler(async (req, res, next) => {
  if (!req.query.names) {
    return next(new ErrorResponse('Please provide student names', 400));
  }
  
  const nameList = req.query.names.split(',').map(name => name.trim());
  
  if (nameList.length === 0) {
    return next(new ErrorResponse('No valid student names provided', 400));
  }
  
  console.log('Searching for form responses for students:', nameList);
  
  // Find form responses where studentName matches any of the provided names
  const formResponses = await FormResponse.find({
    studentName: { $in: nameList }
  })
  .sort('-createdAt')
  .populate({
    path: 'student',
    select: 'name email department class'
  });
  
  // Add email from populated student if available
  const enhancedResponses = formResponses.map(response => {
    const data = response.toObject();
    
    // Add email and department if available from student
    if (data.student) {
      data.studentEmail = data.student.email;
      data.studentDepartment = data.student.department;
    }
    
    return data;
  });
  
  console.log(`Found ${formResponses.length} form responses for the requested students`);
  
  res.status(200).json({
    success: true,
    count: formResponses.length,
    data: enhancedResponses
  });
}); 