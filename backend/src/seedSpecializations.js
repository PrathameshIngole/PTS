/**
 * Seed script to update guide specializations
 * 
 * Run with: node src/seedSpecializations.js
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/project_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Guide specializations mapping
const guideSpecializations = [
  { name: 'Shrinika Auti', specializations: ['Web Development', 'Cloud Computing', 'DevOps'] },
  { name: 'Swati Nikam', specializations: ['Machine Learning', 'Data Science', 'IoT'] },
  { name: 'Rohit Mishra', specializations: ['Mobile App Development', 'Game Development'] },
  { name: 'Sneha Patil', specializations: ['Cybersecurity', 'DevOps'] }
];

// Update guide specializations
async function seedSpecializations() {
  try {
    console.log('Starting guide specialization update...');
    
    for (const guide of guideSpecializations) {
      const user = await User.findOne({ 
        name: guide.name,
        role: 'guide'
      });
      
      if (user) {
        user.specialization = guide.specializations;
        await user.save();
        console.log(`Updated ${guide.name} with specializations: ${guide.specializations.join(', ')}`);
      } else {
        console.log(`Guide not found: ${guide.name}`);
      }
    }
    
    console.log('Guide specializations updated successfully!');
  } catch (error) {
    console.error('Error updating guide specializations:', error);
  } finally {
    mongoose.connection.close();
  }
}

// Run the seed function
seedSpecializations(); 