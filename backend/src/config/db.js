const mongoose = require('mongoose');

/**
 * Connect to MongoDB database
 * Supports both local MongoDB and MongoDB Atlas (cloud)
 */
const connectDB = async () => {
  try {
    // Set the global option to disable transactions
    mongoose.set('autoIndex', true);

    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/project-tracking-system';
    
    // Detect if using MongoDB Atlas (cloud) or local MongoDB
    const isAtlas = mongoUri.includes('mongodb+srv://') || mongoUri.includes('atlas');
    
    // Connection options
    const options = {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    };

    // Configure options based on connection type
    if (isAtlas) {
      // MongoDB Atlas (cloud) configuration
      options.retryWrites = true;
      // Don't set directConnection for Atlas (it uses replica sets)
    } else {
      // Local MongoDB configuration
      options.directConnection = true;
      options.retryWrites = false;
    }

    const conn = await mongoose.connect(mongoUri, options);

    console.log(`MongoDB Connected: ${conn.connection.host}`);
    console.log(`Database: ${conn.connection.name}`);
    console.log(`Connection Type: ${isAtlas ? 'MongoDB Atlas (Cloud)' : 'Local MongoDB'}`);
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB; 