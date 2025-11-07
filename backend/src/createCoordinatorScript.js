require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');
const bcrypt = require('bcryptjs');

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/project-tracking-system', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(async () => {
  console.log('MongoDB Connected');
  
  try {
    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);
    
    // Create coordinator data
    const coordinatorData = {
      name: 'Test Coordinator',
      email: 'coordinator@example.com',
      password: hashedPassword,
      role: 'coordinator',
      department: 'Computer Science',
      isActive: true
    };
    
    // Create new coordinator
    const coordinator = await User.create(coordinatorData);
    
    console.log('Coordinator created successfully:');
    console.log(`Name: ${coordinator.name}`);
    console.log(`Email: ${coordinator.email}`);
    console.log(`Role: ${coordinator.role}`);
    console.log(`Department: ${coordinator.department}`);
    
  } catch (error) {
    console.error('Error creating coordinator:', error);
  }
  
  // Close the connection
  mongoose.connection.close();
  console.log('Connection closed');
})
.catch(err => {
  console.error('Error connecting to MongoDB:', err);
  process.exit(1);
}); 