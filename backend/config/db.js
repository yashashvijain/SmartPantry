const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Set a timeout of 3 seconds for MongoDB connection to avoid hanging startup
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 3000
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    process.env.USE_JSON_DB = 'false';
  } catch (error) {
    console.warn(`⚠️  MongoDB Connection Failed: ${error.message}`);
    console.warn(`🌱  Fairy Magic Fallback: Using local JSON database (backend/data/pantry.json)`);
    process.env.USE_JSON_DB = 'true';
  }
};

module.exports = connectDB;

