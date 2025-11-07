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
    
    // Update submission status if needed
    if (submission.status === 'pending') {
      submission.status = 'resubmitted';
    }
    
    // Save the submission first
    await submission.save();
    console.log('Student response saved successfully');
    
    // Now populate the user data before returning
    await submission.populate([
      { path: 'studentResponse.submittedBy', select: 'name email' }
    ]);
    
    // Notify guide about the response
    if (submission.group.guide) {
      try {
        await Notification.create({
          recipient: submission.group.guide,
          type: 'submission_made', // Changed from submission_response to valid type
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
      data: submission
    });
  } catch (error) {
    console.error('Error in submission response:', error);
    next(error);
  }
}; 