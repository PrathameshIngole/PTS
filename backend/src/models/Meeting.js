const mongoose = require('mongoose');

const MeetingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Meeting title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: [true, 'Group is required'],
    },
    scheduledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Scheduler information is required'],
    },
    scheduledTime: {
      type: Date,
      required: [true, 'Meeting time is required'],
    },
    endTime: {
      type: Date,
    },
    location: {
      type: String,
      enum: ['in-person', 'virtual', 'hybrid'],
      default: 'virtual',
    },
    meetingLink: {
      type: String,
      trim: true,
    },
    meetingAddress: {
      type: String,
      trim: true,
    },
    attendees: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        status: {
          type: String,
          enum: ['pending', 'accepted', 'declined', 'tentative'],
          default: 'pending',
        },
      },
    ],
    agenda: [
      {
        title: String,
        duration: Number, // in minutes
        presenter: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      },
    ],
    notes: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
      default: 'scheduled',
    },
    attachments: [
      {
        name: String,
        path: String,
        uploadDate: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    recurring: {
      isRecurring: {
        type: Boolean,
        default: false,
      },
      frequency: {
        type: String,
        enum: ['daily', 'weekly', 'biweekly', 'monthly'],
      },
      daysOfWeek: [
        {
          type: String,
          enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
        },
      ],
      endDate: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Method to add an attendee
MeetingSchema.methods.addAttendee = function (userId) {
  const attendeeExists = this.attendees.some(
    (attendee) => attendee.user.toString() === userId.toString()
  );

  if (!attendeeExists) {
    this.attendees.push({ user: userId, status: 'pending' });
  }
  return this.save();
};

// Method to update attendee status
MeetingSchema.methods.updateAttendeeStatus = function (userId, status) {
  const attendee = this.attendees.find(
    (attendee) => attendee.user.toString() === userId.toString()
  );

  if (attendee) {
    attendee.status = status;
    return this.save();
  }

  return this;
};

// Method to check if the meeting is upcoming
MeetingSchema.methods.isUpcoming = function () {
  return new Date(this.scheduledTime) > new Date();
};

const Meeting = mongoose.model('Meeting', MeetingSchema);

module.exports = Meeting; 