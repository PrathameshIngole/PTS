/**
 * Guide setup seed script
 * Run with: node src/seedGuides.js
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB Connected'))
.catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1);
});

// Guide data with specializations
const guides = [
  {
    email: 'santosh@gmail.com',
    specialization: ['Database Management', 'Backend Development', 'Information Systems']
  },
  {
    email: 'shrinika@gmail.com',
    specialization: ['Web Development', 'Cloud Computing', 'DevOps']
  },
  {
    email: 'swati@gmail.com',
    specialization: ['Machine Learning', 'Data Science', 'IoT']
  }
];

async function seedGuides() {
  try {
    console.log('Starting guide specialization update...');

    for (const guideData of guides) {
      // Find guide by email
      const guide = await User.findOne({ email: guideData.email, role: 'guide' });
      
      if (guide) {
        // Update existing guide with specializations
        guide.specialization = guideData.specialization;
        await guide.save();
        console.log(`Updated guide: ${guide.name} with specializations: ${guide.specialization.join(', ')}`);
      } else {
        console.log(`Guide with email ${guideData.email} not found`);
      }
    }

    console.log('Guide specialization update completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error updating guide specializations:', error);
    process.exit(1);
  }
}

// Run the seed function
seedGuides(); 