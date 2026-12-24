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

// Online there are no local files to fall back to, so a failed connection is an error.
// The connection is reused while the server stays warm.
let connecting = null;
const connectOnline = () => {
  if (!process.env.MONGODB_URI) return Promise.reject(new Error('MONGODB_URI is not set'));
  process.env.USE_JSON_DB = 'false';
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  connecting ||= mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 })
    .finally(() => { connecting = null; });
  return connecting;
};

module.exports = connectDB;
module.exports.connectOnline = connectOnline;

