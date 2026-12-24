const mongoose = require('mongoose');

const CustomRecipeSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: [true, 'User ID is required']
  },
  title: {
    type: String,
    required: [true, 'Please add a title'],
    trim: true
  },
  cookingTime: {
    type: Number,
    required: [true, 'Please add cooking time (in minutes)']
  },
  detailedIngredients: {
    type: [String],
    required: [true, 'Please add ingredients']
  },
  instructions: {
    type: [String],
    required: [true, 'Please add step-by-step instructions']
  },
  category: {
    type: String,
    enum: ['Meal', 'Snack', 'Beverage', 'Dessert'],
    default: 'Meal'
  },
  isCustomizedVersion: {
    type: Boolean,
    default: false
  },
  originalRecipeId: {
    type: Number
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('CustomRecipe', CustomRecipeSchema);
