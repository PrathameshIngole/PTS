const Group = require('../models/Group');
const Submission = require('../models/Submission');
const Project = require('../models/Project');
const catchAsync = require('../utils/catchAsync');

// Get reports for all groups (coordinator only)
exports.getCoordinatorReports = catchAsync(async (req, res) => {
  if (req.user.role !== 'coordinator') {
    return res.status(403).json({
      status: 'error',
      message: 'Only coordinators can access all group reports'
    });
  }

  const groups = await Group.find()
    .populate('guide', 'name email')
    .populate('students', 'name email')
    .populate('project', 'title description');

  const reports = await Promise.all(groups.map(async (group) => {
    const submissions = await Submission.find({ group: group._id })
      .sort({ createdAt: -1 })
      .populate('submittedBy', 'name email');

    const latestSubmission = submissions[0];
    const submissionCount = submissions.length;

    return {
      groupId: group._id,
      groupName: group.name,
      guide: group.guide,
      students: group.students,
      project: group.project,
      status: group.status,
      latestSubmission: latestSubmission ? {
        id: latestSubmission._id,
        date: latestSubmission.createdAt,
        status: latestSubmission.status,
        submittedBy: latestSubmission.submittedBy
      } : null,
      submissionCount,
      createdAt: group.createdAt
    };
  }));

  res.status(200).json({
    status: 'success',
    data: reports
  });
});

// Get reports for guide's groups only
exports.getGuideReports = catchAsync(async (req, res) => {
  if (req.user.role !== 'guide') {
    return res.status(403).json({
      status: 'error',
      message: 'Only guides can access their group reports'
    });
  }

  const groups = await Group.find({ guide: req.user._id })
    .populate('guide', 'name email')
    .populate('students', 'name email')
    .populate('project', 'title description');

  const reports = await Promise.all(groups.map(async (group) => {
    const submissions = await Submission.find({ group: group._id })
      .sort({ createdAt: -1 })
      .populate('submittedBy', 'name email');

    const latestSubmission = submissions[0];
    const submissionCount = submissions.length;

    return {
      groupId: group._id,
      groupName: group.name,
      guide: group.guide,
      students: group.students,
      project: group.project,
      status: group.status,
      latestSubmission: latestSubmission ? {
        id: latestSubmission._id,
        date: latestSubmission.createdAt,
        status: latestSubmission.status,
        submittedBy: latestSubmission.submittedBy
      } : null,
      submissionCount,
      createdAt: group.createdAt
    };
  }));

  res.status(200).json({
    status: 'success',
    data: reports
  });
});

// Get detailed report for a specific group
exports.getGroupReport = catchAsync(async (req, res) => {
  const { groupId } = req.params;

  const group = await Group.findById(groupId)
    .populate('guide', 'name email')
    .populate('students', 'name email')
    .populate('project', 'title description');

  if (!group) {
    return res.status(404).json({
      status: 'error',
      message: 'Group not found'
    });
  }

  // Check if user has access to this group's report
  if (req.user.role === 'guide' && group.guide._id.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      status: 'error',
      message: 'You do not have access to this group\'s report'
    });
  }

  const submissions = await Submission.find({ group: groupId })
    .sort({ createdAt: -1 })
    .populate('submittedBy', 'name email');

  const report = {
    groupId: group._id,
    groupName: group.name,
    guide: group.guide,
    students: group.students,
    project: group.project,
    status: group.status,
    submissions: submissions.map(sub => ({
      id: sub._id,
      date: sub.createdAt,
      status: sub.status,
      submittedBy: sub.submittedBy,
      feedback: sub.feedback,
      score: sub.score
    })),
    createdAt: group.createdAt
  };

  res.status(200).json({
    status: 'success',
    data: report
  });
}); 