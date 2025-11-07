const Meeting = require('../models/Meeting');
const Group = require('../models/Group');
const Notification = require('../models/Notification');
const User = require('../models/User');

/**
 * Get all meetings
 * @route GET /api/meetings
 * @access Private
 */
exports.getMeetings = async (req, res, next) => {
  try {
    // Parse query parameters
    const groupId = req.query.group;
    const status = req.query.status;
    const upcoming = req.query.upcoming === 'true';
    const query = {};
    
    // Filter by group if provided
    if (groupId) {
      query.group = groupId;
    }
    
    // Filter by status if provided
    if (status) {
      query.status = status;
    }
    
    // Filter by upcoming if provided
    if (upcoming) {
      query.scheduledTime = { $gte: new Date() };
    }
    
    // If user is a student, only show meetings for their groups
    if (req.user.role === 'student') {
      const studentGroups = await Group.find({ students: req.user.id }).select('_id');
      if (studentGroups.length === 0) {
        return res.status(200).json({
          success: true,
          count: 0,
          data: [],
        });
      }
      
      // If no specific group is requested, show all groups the student is part of
      if (!groupId) {
        query.group = { $in: studentGroups.map(group => group._id) };
      }
    }
    
    // If user is a guide, only show meetings for groups they are guiding
    if (req.user.role === 'guide') {
      const guidedGroups = await Group.find({ guide: req.user.id }).select('_id');
      if (guidedGroups.length === 0) {
        return res.status(200).json({
          success: true,
          count: 0,
          data: [],
        });
      }
      
      // If no specific group is requested, show all groups the guide is responsible for
      if (!groupId) {
        query.group = { $in: guidedGroups.map(group => group._id) };
      }
    }

    // Find meetings
    const meetings = await Meeting.find(query)
      .populate('group', 'name')
      .populate('scheduledBy', 'name role')
      .populate('attendees.user', 'name email')
      .sort({ scheduledTime: 1 });

    res.status(200).json({
      success: true,
      count: meetings.length,
      data: meetings,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get meeting by ID
 * @route GET /api/meetings/:id
 * @access Private
 */
exports.getMeetingById = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id)
      .populate('group', 'name students guide')
      .populate('scheduledBy', 'name role')
      .populate('attendees.user', 'name email role')
      .populate('agenda.presenter', 'name email');

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found',
      });
    }

    // Check if user has access to this meeting
    const isCoordinator = req.user.role === 'coordinator';
    const isGuide = meeting.group.guide.toString() === req.user.id;
    const isGroupMember = meeting.group.students.includes(req.user.id);
    const isAttendee = meeting.attendees.some(attendee => attendee.user._id.toString() === req.user.id);

    if (!isCoordinator && !isGuide && !isGroupMember && !isAttendee) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this meeting',
      });
    }

    res.status(200).json({
      success: true,
      data: meeting,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create meeting
 * @route POST /api/meetings
 * @access Private (Guide or Coordinator)
 */
exports.createMeeting = async (req, res, next) => {
  try {
    const { 
      title, 
      description, 
      group, 
      scheduledTime, 
      endTime,
      location,
      meetingLink,
      meetingAddress,
      agenda,
      recurring
    } = req.body;

    // Check if group exists
    const groupExists = await Group.findById(group)
      .populate('students', 'name email')
      .populate('guide', 'name email');
      
    if (!groupExists) {
      return res.status(404).json({
        success: false,
        message: 'Group not found',
      });
    }

    // Check if user has permission to schedule a meeting for this group
    const isCoordinator = req.user.role === 'coordinator';
    const isGroupGuide = groupExists.guide._id.toString() === req.user.id;

    if (!isCoordinator && !isGroupGuide) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to schedule meetings for this group',
      });
    }

    // Create list of attendees
    const attendees = [
      { user: groupExists.guide._id, status: 'accepted' },
      ...groupExists.students.map(student => ({
        user: student._id,
        status: 'pending',
      })),
    ];

    // Create meeting
    const meeting = await Meeting.create({
      title,
      description,
      group,
      scheduledBy: req.user.id,
      scheduledTime,
      endTime,
      location,
      meetingLink,
      meetingAddress,
      attendees,
      agenda: agenda || [],
      recurring: recurring || { isRecurring: false },
    });

    // Populate meeting details
    await meeting.populate([
      { path: 'group', select: 'name' },
      { path: 'scheduledBy', select: 'name role' },
      { path: 'attendees.user', select: 'name email' },
    ]);

    // Notify attendees
    const attendeeIds = attendees
      .filter(attendee => attendee.user.toString() !== req.user.id)
      .map(attendee => attendee.user);
    
    if (attendeeIds.length > 0) {
      await Notification.notifyMany(
        attendeeIds,
        {
          sender: req.user.id,
          type: 'meeting_scheduled',
          title: 'New Meeting Scheduled',
          message: `A new meeting "${title}" has been scheduled for ${new Date(scheduledTime).toLocaleString()}`,
          link: `/meetings/${meeting._id}`,
          relatedResource: {
            type: 'meeting',
            id: meeting._id
          }
        }
      );
    }

    res.status(201).json({
      success: true,
      message: 'Meeting created successfully',
      data: meeting,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update meeting
 * @route PUT /api/meetings/:id
 * @access Private (Meeting Scheduler or Coordinator)
 */
exports.updateMeeting = async (req, res, next) => {
  try {
    const { 
      title, 
      description, 
      scheduledTime, 
      endTime,
      location,
      meetingLink,
      meetingAddress,
      agenda,
      notes,
      status,
      attachments,
      recurring
    } = req.body;

    const meeting = await Meeting.findById(req.params.id)
      .populate('group', 'guide');

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found',
      });
    }

    // Check if user has permission to update this meeting
    const isCoordinator = req.user.role === 'coordinator';
    const isScheduler = meeting.scheduledBy.toString() === req.user.id;
    const isGroupGuide = meeting.group.guide.toString() === req.user.id;

    if (!isCoordinator && !isScheduler && !isGroupGuide) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this meeting',
      });
    }

    // Build update object
    const updateData = {};
    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (scheduledTime) updateData.scheduledTime = scheduledTime;
    if (endTime) updateData.endTime = endTime;
    if (location) updateData.location = location;
    if (meetingLink) updateData.meetingLink = meetingLink;
    if (meetingAddress) updateData.meetingAddress = meetingAddress;
    if (agenda) updateData.agenda = agenda;
    if (notes) updateData.notes = notes;
    if (status) updateData.status = status;
    if (attachments) updateData.attachments = attachments;
    if (recurring) updateData.recurring = recurring;

    // Update meeting
    const updatedMeeting = await Meeting.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    )
      .populate('group', 'name')
      .populate('scheduledBy', 'name role')
      .populate('attendees.user', 'name email');

    // Determine if we need to notify attendees (if time or location changed)
    const shouldNotify = scheduledTime || location || meetingLink || meetingAddress || status === 'cancelled';
    
    if (shouldNotify) {
      // Get attendee IDs
      const attendeeIds = updatedMeeting.attendees
        .filter(attendee => attendee.user._id.toString() !== req.user.id)
        .map(attendee => attendee.user._id);
      
      if (attendeeIds.length > 0) {
        let notificationTitle = 'Meeting Updated';
        let notificationMessage = `The meeting "${updatedMeeting.title}" has been updated`;
        
        if (status === 'cancelled') {
          notificationTitle = 'Meeting Cancelled';
          notificationMessage = `The meeting "${updatedMeeting.title}" has been cancelled`;
        }
        
        await Notification.notifyMany(
          attendeeIds,
          {
            sender: req.user.id,
            type: 'meeting_scheduled',
            title: notificationTitle,
            message: notificationMessage,
            link: `/meetings/${updatedMeeting._id}`,
            relatedResource: {
              type: 'meeting',
              id: updatedMeeting._id
            }
          }
        );
      }
    }

    res.status(200).json({
      success: true,
      message: 'Meeting updated successfully',
      data: updatedMeeting,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete meeting
 * @route DELETE /api/meetings/:id
 * @access Private (Meeting Scheduler or Coordinator)
 */
exports.deleteMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id)
      .populate('group', 'guide');

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found',
      });
    }

    // Check if user has permission to delete this meeting
    const isCoordinator = req.user.role === 'coordinator';
    const isScheduler = meeting.scheduledBy.toString() === req.user.id;
    const isGroupGuide = meeting.group.guide.toString() === req.user.id;

    if (!isCoordinator && !isScheduler && !isGroupGuide) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this meeting',
      });
    }

    await meeting.deleteOne();

    // Notify attendees
    const attendeeIds = meeting.attendees
      .filter(attendee => attendee.user.toString() !== req.user.id)
      .map(attendee => attendee.user);
    
    if (attendeeIds.length > 0) {
      await Notification.notifyMany(
        attendeeIds,
        {
          sender: req.user.id,
          type: 'meeting_scheduled',
          title: 'Meeting Cancelled',
          message: `The meeting "${meeting.title}" scheduled for ${new Date(meeting.scheduledTime).toLocaleString()} has been cancelled`,
          link: '/meetings',
          relatedResource: {
            type: 'meeting',
            id: meeting._id
          }
        }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Meeting deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update attendee status
 * @route PUT /api/meetings/:id/attendees/:userId
 * @access Private
 */
exports.updateAttendeeStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    // Validate status
    if (!['pending', 'accepted', 'declined', 'tentative'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Use "pending", "accepted", "declined", or "tentative"',
      });
    }

    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found',
      });
    }

    // Check if user is updating their own status
    const isSelf = req.params.userId === req.user.id;
    
    // Check if user is coordinator or meeting scheduler
    const isCoordinator = req.user.role === 'coordinator';
    const isScheduler = meeting.scheduledBy.toString() === req.user.id;
    
    if (!isSelf && !isCoordinator && !isScheduler) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update attendee status',
      });
    }

    // Update attendee status
    const updatedMeeting = await meeting.updateAttendeeStatus(req.params.userId, status);
    
    // Populate meeting details
    await updatedMeeting.populate([
      { path: 'group', select: 'name' },
      { path: 'scheduledBy', select: 'name role' },
      { path: 'attendees.user', select: 'name email' },
    ]);

    // If not updating own status, notify the attendee
    if (!isSelf) {
      await Notification.createNotification({
        recipient: req.params.userId,
        sender: req.user.id,
        type: 'meeting_scheduled',
        title: 'Meeting Status Updated',
        message: `Your status for the meeting "${meeting.title}" has been updated to ${status}`,
        link: `/meetings/${meeting._id}`,
        relatedResource: {
          type: 'meeting',
          id: meeting._id
        }
      });
    }
    
    // If declining and is not the scheduler, notify the scheduler
    if (status === 'declined' && isSelf && req.user.id !== meeting.scheduledBy.toString()) {
      await Notification.createNotification({
        recipient: meeting.scheduledBy,
        sender: req.user.id,
        type: 'meeting_scheduled',
        title: 'Meeting Attendance Update',
        message: `${req.user.name} has declined the meeting "${meeting.title}"`,
        link: `/meetings/${meeting._id}`,
        relatedResource: {
          type: 'meeting',
          id: meeting._id
        }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Attendee status updated successfully',
      data: updatedMeeting,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Add attendee to meeting
 * @route POST /api/meetings/:id/attendees
 * @access Private (Meeting Scheduler or Coordinator)
 */
exports.addAttendee = async (req, res, next) => {
  try {
    const { userId } = req.body;

    const meeting = await Meeting.findById(req.params.id)
      .populate('group', 'guide');

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found',
      });
    }

    // Check if user has permission to add attendees
    const isCoordinator = req.user.role === 'coordinator';
    const isScheduler = meeting.scheduledBy.toString() === req.user.id;
    const isGroupGuide = meeting.group.guide.toString() === req.user.id;

    if (!isCoordinator && !isScheduler && !isGroupGuide) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to add attendees to this meeting',
      });
    }

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Add attendee
    const updatedMeeting = await meeting.addAttendee(userId);
    
    // Populate meeting details
    await updatedMeeting.populate([
      { path: 'group', select: 'name' },
      { path: 'scheduledBy', select: 'name role' },
      { path: 'attendees.user', select: 'name email' },
    ]);

    // Notify the added attendee
    await Notification.createNotification({
      recipient: userId,
      sender: req.user.id,
      type: 'meeting_scheduled',
      title: 'Added to Meeting',
      message: `You have been added to the meeting "${meeting.title}" scheduled for ${new Date(meeting.scheduledTime).toLocaleString()}`,
      link: `/meetings/${meeting._id}`,
      relatedResource: {
        type: 'meeting',
        id: meeting._id
      }
    });

    res.status(200).json({
      success: true,
      message: 'Attendee added successfully',
      data: updatedMeeting,
    });
  } catch (error) {
    next(error);
  }
}; 