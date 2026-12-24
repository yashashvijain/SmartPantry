const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

const User = require('../models/User');
const CustomRecipe = require('../models/CustomRecipe');
const PantryItem = require('../models/PantryItem');
const Session = require('../models/Session');
const PasswordReset = require('../models/PasswordReset');
const Recipe = require('../models/Recipe');

dotenv.config({ path: path.join(__dirname, '../.env') });

const clearDB = async () => {
  // 1. Clear MongoDB (if URI is present)
  try {
    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 3000
      });
      console.log('Connected to MongoDB for clearing...');
      
      await User.deleteMany({});
      console.log('Cleared all MongoDB users.');
      
      await CustomRecipe.deleteMany({});
      console.log('Cleared all MongoDB custom recipes.');

      // Pantry items and sessions belong to users, so they go too
      await PantryItem.deleteMany({});
      await Session.deleteMany({});
      await PasswordReset.deleteMany({});
      await Recipe.deleteMany({}); // Starter recipes are added again when the app is used
      console.log('Cleared all MongoDB pantry items and sessions.');
    }
  } catch (error) {
    console.error('Error clearing MongoDB:', error.message);
  } finally {
    await mongoose.disconnect();
  }

  // 2. Clear JSON files
  try {
    const usersPath = path.join(__dirname, '../data/users.json');
    const customRecipesPath = path.join(__dirname, '../data/custom_recipes.json');
    const recipesPath = path.join(__dirname, '../data/recipes.json');

    if (fs.existsSync(usersPath)) {
      fs.writeFileSync(usersPath, JSON.stringify([], null, 2));
      console.log('Cleared users.json.');
    }
    for (const file of ['pantry.json', 'sessions.json', 'password_resets.json']) {
      const filePath = path.join(__dirname, '../data', file);
      if (fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify([], null, 2));
        console.log(`Cleared ${file}.`);
      }
    }
    if (fs.existsSync(customRecipesPath)) {
      fs.writeFileSync(customRecipesPath, JSON.stringify([], null, 2));
      console.log('Cleared custom_recipes.json.');
    }
    if (fs.existsSync(recipesPath)) {
      const data = fs.readFileSync(recipesPath, 'utf8');
      const recipes = JSON.parse(data);
      const cleanedRecipes = recipes.map(r => ({
        ...r,
        reviews: []
      }));
      // Filter out custom recipes (which have random 4-digit ids >= 1000)
      const defaultRecipes = cleanedRecipes.filter(r => r.id < 1000); 
      fs.writeFileSync(recipesPath, JSON.stringify(defaultRecipes, null, 2));
      console.log('Cleared reviews and custom recipes in recipes.json.');
    }
  } catch (error) {
    console.error('Error clearing JSON database:', error.message);
  }

  console.log('Database and website profiles/reviews successfully wiped! 🧹🧹');
  process.exit(0);
};

clearDB();
