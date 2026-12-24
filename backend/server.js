const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const app = require('./app');
const connectDB = require('./config/db');
const { initCron } = require('./cron/expirationTracker');

// Port configuration
const PORT = process.env.PORT || 5000;

// Settle which database is in use before accepting requests
const start = async () => {
  await connectDB();
  initCron();
  app.listen(PORT, () => {
    console.log(`🧚 Server running in dev mode on port ${PORT}`);
  });
};

start();
