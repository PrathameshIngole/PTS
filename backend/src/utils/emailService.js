const nodemailer = require('nodemailer');

// Create nodemailer transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

/**
 * Email service for sending notifications
 */
const sendEmail = async (options) => {
  // Configure email options
  const mailOptions = {
    from: `Project Tracking System <${process.env.EMAIL_FROM}>`,
    to: options.to,
    subject: options.subject,
    html: options.html
  };

  // Send email
  await transporter.sendMail(mailOptions);
};

/**
 * Send welcome email to new users
 * @param {Object} user - User document from database
 * @returns {Promise} Result of email sending operation
 */
exports.sendWelcomeEmail = async (user) => {
  try {
    const mailOptions = {
      from: `"Project Tracking System" <${process.env.EMAIL_FROM}>`,
      to: user.email,
      subject: 'Welcome to the Project Tracking System',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Welcome to the Project Tracking System!</h2>
          <p>Hello ${user.name},</p>
          <p>Thank you for joining our platform. Your account has been successfully created as a <strong>${user.role}</strong>.</p>
          <p>You can now log in to your account and start using our system.</p>
          <p>If you have any questions or need assistance, please contact our support team.</p>
          <p>Best regards,<br>The Project Tracking System Team</p>
        </div>
      `
    };

    return await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

/**
 * Send project approval notification
 * @param {Object} project - Project document
 * @param {Object} user - User to notify (project submitter)
 * @returns {Promise} Result of email sending operation
 */
exports.sendProjectApprovalEmail = async (project, user) => {
  try {
    const mailOptions = {
      from: `"Project Tracking System" <${process.env.EMAIL_FROM}>`,
      to: user.email,
      subject: 'Your Project Has Been Approved',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Project Approved</h2>
          <p>Hello ${user.name},</p>
          <p>We are pleased to inform you that your project <strong>${project.title}</strong> has been approved.</p>
          <p>You can now proceed with the implementation of your project. A guide will be assigned to help you throughout the process.</p>
          <p>Project details:</p>
          <ul>
            <li><strong>Project ID:</strong> ${project._id}</li>
            <li><strong>Title:</strong> ${project.title}</li>
            <li><strong>Domain:</strong> ${project.domain}</li>
            <li><strong>Status:</strong> ${project.status}</li>
          </ul>
          <p>You will receive further notifications as your project progresses.</p>
          <p>Best regards,<br>The Project Tracking System Team</p>
        </div>
      `
    };

    return await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

/**
 * Send project rejection notification
 * @param {Object} project - Project document
 * @param {Object} user - User to notify (project submitter)
 * @param {String} reason - Reason for rejection
 * @returns {Promise} Result of email sending operation
 */
exports.sendProjectRejectionEmail = async (project, user, reason) => {
  try {
    const mailOptions = {
      from: `"Project Tracking System" <${process.env.EMAIL_FROM}>`,
      to: user.email,
      subject: 'Your Project Needs Revision',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Project Needs Revision</h2>
          <p>Hello ${user.name},</p>
          <p>We have reviewed your project <strong>${project.title}</strong> and determined that it needs some revisions before it can be approved.</p>
          <p><strong>Feedback:</strong> ${reason || 'Please review the project details and make necessary adjustments.'}</p>
          <p>Project details:</p>
          <ul>
            <li><strong>Project ID:</strong> ${project._id}</li>
            <li><strong>Title:</strong> ${project.title}</li>
            <li><strong>Domain:</strong> ${project.domain}</li>
            <li><strong>Status:</strong> ${project.status}</li>
          </ul>
          <p>Please make the necessary revisions and resubmit your project.</p>
          <p>Best regards,<br>The Project Tracking System Team</p>
        </div>
      `
    };

    return await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

/**
 * Send guide assignment notification
 * @param {Object} group - Group document
 * @param {Object} project - Project document
 * @param {Object} guide - Guide user document
 * @returns {Promise} Result of email sending operation
 */
exports.sendGuideAssignmentEmail = async (group, project, guide) => {
  try {
    const mailOptions = {
      from: `"Project Tracking System" <${process.env.EMAIL_FROM}>`,
      to: guide.email,
      subject: 'You Have Been Assigned as a Guide',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>New Group Assignment</h2>
          <p>Hello ${guide.name},</p>
          <p>You have been assigned as a guide for the group <strong>${group.name}</strong> working on the project <strong>${project.title}</strong>.</p>
          <p>Group details:</p>
          <ul>
            <li><strong>Group Name:</strong> ${group.name}</li>
            <li><strong>Project:</strong> ${project.title}</li>
            <li><strong>Number of Students:</strong> ${group.students.length}</li>
          </ul>
          <p>Please log in to the system to view more details about the group and the project.</p>
          <p>Best regards,<br>The Project Tracking System Team</p>
        </div>
      `
    };

    return await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

/**
 * Send milestone notification to students
 * @param {Object} milestone - Milestone document
 * @param {Object} project - Project document
 * @param {Array} students - Array of student users
 * @returns {Promise} Result of email sending operation
 */
exports.sendMilestoneNotificationEmail = async (milestone, project, students) => {
  try {
    const emailPromises = students.map(async (student) => {
      const mailOptions = {
        from: `"Project Tracking System" <${process.env.EMAIL_FROM}>`,
        to: student.email,
        subject: 'New Milestone Added to Your Project',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>New Milestone</h2>
            <p>Hello ${student.name},</p>
            <p>A new milestone has been added to your project <strong>${project.title}</strong>.</p>
            <p>Milestone details:</p>
            <ul>
              <li><strong>Title:</strong> ${milestone.title}</li>
              <li><strong>Description:</strong> ${milestone.description}</li>
              <li><strong>Due Date:</strong> ${new Date(milestone.dueDate).toDateString()}</li>
            </ul>
            <p>Please log in to the system to view more details and start working on this milestone.</p>
            <p>Best regards,<br>The Project Tracking System Team</p>
          </div>
        `
      };

      return await transporter.sendMail(mailOptions);
    });

    return await Promise.all(emailPromises);
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

/**
 * Send meeting notification to group members
 * @param {Object} meeting - Meeting details
 * @param {Object} group - Group document
 * @param {Array} recipients - Array of users to notify
 * @returns {Promise} Result of email sending operation
 */
exports.sendMeetingNotificationEmail = async (meeting, group, recipients) => {
  try {
    const emailPromises = recipients.map(async (recipient) => {
      const mailOptions = {
        from: `"Project Tracking System" <${process.env.EMAIL_FROM}>`,
        to: recipient.email,
        subject: 'New Meeting Scheduled',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Meeting Scheduled</h2>
            <p>Hello ${recipient.name},</p>
            <p>A new meeting has been scheduled for your group <strong>${group.name}</strong>.</p>
            <p>Meeting details:</p>
            <ul>
              <li><strong>Title:</strong> ${meeting.title}</li>
              <li><strong>Date:</strong> ${new Date(meeting.date).toLocaleString()}</li>
              <li><strong>Agenda:</strong> ${meeting.agenda}</li>
              ${meeting.location ? `<li><strong>Location:</strong> ${meeting.location}</li>` : ''}
              ${meeting.link ? `<li><strong>Meeting Link:</strong> <a href="${meeting.link}">${meeting.link}</a></li>` : ''}
            </ul>
            <p>Please make sure to attend this meeting as it is important for your project progress.</p>
            <p>Best regards,<br>The Project Tracking System Team</p>
          </div>
        `
      };

      return await transporter.sendMail(mailOptions);
    });

    return await Promise.all(emailPromises);
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

/**
 * Send password reset email
 * @param {Object} user - User document
 * @param {String} resetToken - Password reset token
 * @param {String} resetUrl - Password reset URL
 * @returns {Promise} Result of email sending operation
 */
exports.sendPasswordResetEmail = async (user, resetToken, resetUrl) => {
  try {
    const mailOptions = {
      from: `"Project Tracking System" <${process.env.EMAIL_FROM}>`,
      to: user.email,
      subject: 'Password Reset Instructions',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Password Reset Request</h2>
          <p>Hello ${user.name},</p>
          <p>You requested a password reset for your Project Tracking System account.</p>
          <p>Please click the link below to reset your password. This link will expire in 10 minutes.</p>
          <p><a href="${resetUrl}" style="display: inline-block; padding: 10px 20px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 4px;">Reset Password</a></p>
          <p>If you did not request a password reset, please ignore this email and your password will remain unchanged.</p>
          <p>Best regards,<br>The Project Tracking System Team</p>
        </div>
      `
    };

    return await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendProjectApprovalEmail,
  sendProjectRejectionEmail,
  sendGuideAssignmentEmail,
  sendMilestoneNotificationEmail,
  sendMeetingNotificationEmail,
  sendPasswordResetEmail
}; 