const mongoose = require('mongoose');

// Recipes everyone can see: starter, shared, favourited and reviewed ones
const RecipeSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  title: { type: String, required: true },
  image: String,
  usedIngredients: [String],
  missedIngredients: [String],
  summary: { type: String, default: '' },
  diet: { type: String, default: 'Vegetarian' },
  detailedIngredients: [String],
  instructions: [String],
  reviews: [{ _id: false, name: String, rating: Number, comment: String, date: String }],
  createdBy: String,
  createdById: String,
  // Set on generated recipes nobody has kept yet; MongoDB removes them after this date
  expiresAt: { type: Date, expires: 0 }
});

module.exports = mongoose.model('Recipe', RecipeSchema);
