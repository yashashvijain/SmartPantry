const express = require('express');
const router = express.Router();
const { searchRecipes, getRecipeLibrary, spriteChat, getCustomRecipes, createCustomRecipe, deleteCustomRecipe } = require('../controllers/recipeController');
const { postReview, createRecipe } = require('../controllers/userController');

router.get('/search', searchRecipes);
router.get('/library', getRecipeLibrary);
router.post('/shared', createRecipe);
router.get('/custom', getCustomRecipes);
router.post('/custom', createCustomRecipe);
router.delete('/custom/:id', deleteCustomRecipe);
router.post('/:id/review', postReview);
router.post('/chat', spriteChat);

module.exports = router;
