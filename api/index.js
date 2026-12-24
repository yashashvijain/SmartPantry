// Runs the backend on Vercel. On your own computer, backend/server.js is used instead.
const app = require('../backend/app');
const { connectOnline } = require('../backend/config/db');

module.exports = async (req, res) => {
  try {
    await connectOnline();
  } catch (error) {
    console.error('Database connection failed:', error.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      success: false,
      error: 'The website is not connected to its database yet. Please try again later.'
    }));
    return;
  }
  app(req, res);
};
