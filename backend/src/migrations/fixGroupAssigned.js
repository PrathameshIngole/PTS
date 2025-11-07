/**
 * Migration script to fix the groupAssigned field in FormResponse
 * This script converts boolean groupAssigned values to null or proper ObjectIds
 * 
 * Run with: node src/migrations/fixGroupAssigned.js
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const FormResponse = require('../models/FormResponse');
const Group = require('../models/Group');

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/project_management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

async function migrateFormResponses() {
  console.log('Starting migration of FormResponse documents...');
  
  try {
    // Find all FormResponses with a boolean groupAssigned
    const formResponses = await FormResponse.find({});
    
    console.log(`Found ${formResponses.length} FormResponse documents to check`);
    
    let updatedCount = 0;
    let failedCount = 0;
    
    for (const response of formResponses) {
      try {
        // Check if groupAssigned is a boolean
        if (typeof response.groupAssigned === 'boolean') {
          console.log(`Fixing FormResponse ${response._id} - groupAssigned is ${response.groupAssigned}`);
          
          if (response.projectAssigned) {
            // Look for a group associated with this project and student
            const group = await Group.findOne({
              project: response.projectAssigned,
              students: response.student
            });
            
            if (group) {
              // Update with the actual group ID
              await FormResponse.updateOne(
                { _id: response._id },
                { groupAssigned: group._id }
              );
              console.log(`  Updated with group ID: ${group._id}`);
            } else {
              // If no group found, set to null
              await FormResponse.updateOne(
                { _id: response._id },
                { $unset: { groupAssigned: "" } }
              );
              console.log('  No group found, removed groupAssigned field');
            }
          } else {
            // If no project, set to null
            await FormResponse.updateOne(
              { _id: response._id },
              { $unset: { groupAssigned: "" } }
            );
            console.log('  No project found, removed groupAssigned field');
          }
          
          updatedCount++;
        }
      } catch (err) {
        console.error(`  Error updating FormResponse ${response._id}:`, err);
        failedCount++;
      }
    }
    
    console.log(`Migration complete. Updated: ${updatedCount}, Failed: ${failedCount}`);
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    mongoose.connection.close();
    console.log('Database connection closed.');
  }
}

// Run the migration
migrateFormResponses(); 