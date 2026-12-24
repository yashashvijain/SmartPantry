const express = require('express');
const cors = require('cors');
const requireAuth = require('./middleware/requireAuth');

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

module.exports = app;
