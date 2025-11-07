const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Form = require('./models/Form');
const User = require('./models/User');

// Load env vars
dotenv.config();

// Connect to database
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const createDefaultForm = async () => {
  try {
    console.log('Creating default student application form...');
    
    // Find a coordinator user to use as the form creator
    const coordinator = await User.findOne({ role: 'coordinator' });
    
    if (!coordinator) {
      console.error('No coordinator found. Please create a coordinator user first.');
      process.exit(1);
    }

    // Define the default student application form
    const studentForm = {
      title: 'Student Project Application',
      description: 'Please fill out this form to apply for a project. You can add all team members who will be working with you.',
      type: 'student_application',
      status: 'active',
      department: coordinator.department || 'Computer Science',
      createdBy: coordinator._id,
      fields: [
        {
          name: 'groupLeaderName',
          label: 'Group Leader Name',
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
          name: 'preferredDomain',
          label: 'Preferred Domain',
          type: 'select',
          required: true,
          options: [
            { label: 'Web Development', value: 'web' },
            { label: 'Mobile App Development', value: 'mobile' },
            { label: 'Machine Learning', value: 'ml' },
            { label: 'Data Science', value: 'data' },
            { label: 'IoT', value: 'iot' },
            { label: 'Cloud Computing', value: 'cloud' },
            { label: 'Blockchain', value: 'blockchain' },
            { label: 'Other', value: 'other' }
          ]
        },
        {
          name: 'projectName',
          label: 'Project Name',
          type: 'text',
          required: true
        },
        {
          name: 'projectDescription',
          label: 'Project Description',
          type: 'textarea',
          required: true
        },
        {
          name: 'teamMembers',
          label: 'Team Members',
          type: 'array',
          required: true,
          arrayFields: [
            {
              name: 'email',
              label: 'Email',
              type: 'email',
              required: true
            },
            {
              name: 'name',
              label: 'Name',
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

    // Check if a default form already exists
    const existingForm = await Form.findOne({
      title: 'Student Project Application',
      createdBy: coordinator._id
    });

    if (existingForm) {
      console.log('Updating existing default form...');
      await Form.findByIdAndUpdate(existingForm._id, studentForm);
      console.log(`Default form updated with ID: ${existingForm._id}`);
    } else {
      console.log('Creating new default form...');
      const newForm = await Form.create(studentForm);
      console.log(`Default form created with ID: ${newForm._id}`);
    }

    console.log('Done!');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
};

createDefaultForm(); 