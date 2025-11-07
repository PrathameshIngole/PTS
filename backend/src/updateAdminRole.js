require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/project-tracking-system', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(async () => {
  console.log('MongoDB Connected');
  
  try {
    // Update the admin user - replace 'admin@example.com' with the actual email
    const updatedUser = await User.findOneAndUpdate(
      { email: 'admin@example.com' }, 
      { role: 'admin' },
      { new: true }
    );
    
    if (updatedUser) {
      console.log('User updated successfully:');
      console.log(`Name: ${updatedUser.name}`);
      console.log(`Email: ${updatedUser.email}`);
      console.log(`Role: ${updatedUser.role}`);
    } else {
      console.log('User not found. Make sure the email is correct.');
    }
  } catch (error) {
    console.error('Error updating user:', error);
  }
  
  // Close the connection
  mongoose.connection.close();
  console.log('Connection closed');
})
.catch(err => {
  console.error('Error connecting to MongoDB:', err);
  process.exit(1);
}); 