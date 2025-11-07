const mongoose = require('mongoose');

const GroupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Group name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project is required'],
    },
    students: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    guide: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Guide is required'],
    },
    status: {
      type: String,
      enum: ['forming', 'active', 'completed', 'archived'],
      default: 'forming',
    },
    performance: {
      rating: {
        type: Number,
        min: 0,
        max: 5,
        default: 0,
      },
      comments: String,
    },
    meetingSchedule: {
      frequency: {
        type: String,
        enum: ['weekly', 'biweekly', 'monthly', 'custom'],
        default: 'weekly',
      },
      preferredDay: {
        type: String,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
        default: 'friday',
      },
      preferredTime: String,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for submissions related to this group
GroupSchema.virtual('submissions', {
  ref: 'Submission',
  localField: '_id',
  foreignField: 'group',
});

// Virtual for meetings related to this group
GroupSchema.virtual('meetings', {
  ref: 'Meeting',
  localField: '_id',
  foreignField: 'group',
});

// Method to check if the group is full
GroupSchema.methods.isFull = async function () {
  try {
    const project = await mongoose.model('Project').findById(this.project);
    if (!project) return true;
    return this.students.length >= project.maxStudentsPerGroup;
  } catch (error) {
    return true;
  }
};

// Method to add a student to the group
GroupSchema.methods.addStudent = function (studentId) {
  if (!this.students.includes(studentId)) {
    this.students.push(studentId);
  }
  return this.save();
};

// Method to remove a student from the group
GroupSchema.methods.removeStudent = function (studentId) {
  this.students = this.students.filter(
    (student) => student.toString() !== studentId.toString()
  );
  return this.save();
};

// Method to change guide
GroupSchema.methods.changeGuide = function(guideId) {
  this.guide = guideId;
  return this.save();
};

// Method to schedule a meeting
GroupSchema.methods.scheduleMeeting = function(meetingData) {
  this.meetingSchedule.push(meetingData);
  return this.save();
};

// Method to update performance based on milestones
GroupSchema.methods.updatePerformance = function() {
  if (!this.milestoneProgress.length) {
    this.performance = 0;
    return this.save();
  }
  
  const approvedMilestones = this.milestoneProgress.filter(
    milestone => milestone.submissionStatus === 'approved'
  ).length;
  
  this.performance = Math.round((approvedMilestones / this.milestoneProgress.length) * 100);
  return this.save();
};

// Method to check if all group members are assigned
GroupSchema.methods.isComplete = function() {
  return this.students.length > 0 && this.guide != null;
};

// Static method to check if students are already in other groups
GroupSchema.statics.checkStudentAssignments = async function(studentIds) {
  if (!studentIds || !studentIds.length) return { hasConflicts: false };
  
  // Find all groups that contain any of the provided student IDs
  const existingGroups = await this.find({
    'students': { $in: studentIds }
  }).populate('project', 'title');
  
  if (existingGroups.length === 0) return { hasConflicts: false };
  
  // Create a map of student IDs to existing group details
  const studentAssignments = {};
  existingGroups.forEach(group => {
    group.students.forEach(studentId => {
      const studentIdStr = studentId.toString();
      if (studentIds.some(id => id.toString() === studentIdStr)) {
        if (!studentAssignments[studentIdStr]) {
          studentAssignments[studentIdStr] = [];
        }
        studentAssignments[studentIdStr].push({
          projectId: group.project._id,
          project: group.project.title,
          groupId: group._id,
          group: group.name
        });
      }
    });
  });
  
  // If no conflicts found (shouldn't happen based on earlier check, but just in case)
  if (Object.keys(studentAssignments).length === 0) return { hasConflicts: false };
  
  // Get student names for better error messages
  const studentsWithAssignments = await mongoose.model('User').find({
    _id: { $in: Object.keys(studentAssignments).map(id => new mongoose.Types.ObjectId(id)) }
  }).select('name email');
  
  // Create detailed error message
  const errorDetails = studentsWithAssignments.map(student => {
    const assignments = studentAssignments[student._id.toString()];
    return {
      id: student._id,
      name: student.name,
      email: student.email,
      assignments: assignments
    };
  });
  
  return { 
    hasConflicts: true, 
    conflictDetails: errorDetails 
  };
};

// Helper function to convert class code to user-friendly name
const getClassName = (classCode) => {
  const classNames = {
    'FE': 'First Year',
    'SE': 'Second Year',
    'TE': 'Third Year',
    'BE': 'Fourth Year'
  };
  return classNames[classCode] || classCode;
};

// Static method to check if students are from the same department and class
GroupSchema.statics.validateStudentCompatibility = async function(studentIds) {
  if (!studentIds || !studentIds.length) return { isValid: true };
  
  console.log('==== VALIDATING STUDENT COMPATIBILITY ====');
  console.log('Student IDs to validate:', studentIds);
  
  // Find all students with complete information
  const students = await mongoose.model('User').find({
    _id: { $in: studentIds.map(id => new mongoose.Types.ObjectId(id)) }
  }).select('name email department class');
  
  console.log('Found students:', students.length);
  
  if (students.length === 0) {
    console.log('No students found - validation passed by default');
    return { isValid: true };
  }
  
  if (students.length === 1) {
    console.log('Only one student - validation passed by default');
    return { isValid: true }; 
  }
  
  // Log each student's details
  students.forEach(student => {
    console.log(`Student: ${student.name}, Department: ${student.department || 'missing'}, Class: ${student.class || 'missing'}`);
  });
  
  // Check if any student is missing department or class info
  const incompleteStudents = students.filter(s => !s.department || !s.class);
  if (incompleteStudents.length > 0) {
    console.log('Some students are missing department or class information:', 
      incompleteStudents.map(s => s.name));
    
    return { 
      isValid: false, 
      referenceStudent: null,
      incompatibleStudents: incompleteStudents.map(student => ({
        id: student._id,
        name: student.name,
        email: student.email,
        department: student.department || 'Not specified',
        class: student.class || 'Not specified',
        issue: 'Missing department or class information'
      }))
    };
  }

  // Get the first student as reference
  const referenceStudent = students[0];
  console.log('Reference student:', referenceStudent.name, 
    'Department:', referenceStudent.department, 
    'Class:', referenceStudent.class);

  // Check if any student has a different class than the reference student
  const incompatibleStudents = students.filter(student => 
    student.class !== referenceStudent.class
  );
  
  if (incompatibleStudents.length === 0) {
    console.log('All students are from the same class - VALIDATION PASSED');
    return { isValid: true };
  }
  
  // Create detailed error information for incompatible students
  console.log('Incompatible students detected:', incompatibleStudents.length);
  incompatibleStudents.forEach(student => {
    console.log(`- ${student.name}: Class=${student.class}`);
    console.log(`  Required: Class=${referenceStudent.class}`);
  });
  
  console.log('VALIDATION FAILED - Students from different classes cannot be added to the same project');
  
  return { 
    isValid: false, 
    referenceStudent: {
      name: referenceStudent.name,
      department: referenceStudent.department,
      class: referenceStudent.class,
      className: getClassName(referenceStudent.class)
    },
    incompatibleStudents: incompatibleStudents.map(student => ({
      id: student._id,
      name: student.name,
      email: student.email,
      department: student.department,
      class: student.class,
      className: getClassName(student.class)
    }))
  };
};

const Group = mongoose.model('Group', GroupSchema);

module.exports = Group; 