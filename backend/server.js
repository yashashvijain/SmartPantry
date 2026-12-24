const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { initCron } = require('./cron/expirationTracker');
const requireAuth = require('./middleware/requireAuth');

// Load environment variables
dotenv.config();

// Initialize Express App
const app = express();

// Body Parser Middleware
app.use(express.json());

// CORS Middleware
app.use(cors());

// Mount Routes
app.use('/api/pantry', requireAuth, require('./routes/pantryRoutes'));
app.use('/api/recipes', requireAuth, require('./routes/recipeRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/ai-chef', requireAuth, require('./routes/aiChefRoutes'));


// Simple welcome route
app.get('/', (req, res) => {
  res.send('🧚 Welcome to the Smart Pantry & Recipe Finder API!');
});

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
