const Recipe = require('../models/Recipe');
const jsonDb = require('./jsonDb');
const starterRecipes = require('./starterRecipes');

// Shared recipes and their reviews, in MongoDB or in the JSON files
const isFallback = () => process.env.USE_JSON_DB !== 'false';

const UNKEPT_DAYS = 30;
const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?auto=format&fit=crop&q=80&w=600';
const HIDDEN = '-_id -__v -expiresAt';

const insertIfMissing = (recipes) => Recipe.bulkWrite(recipes.map(recipe => ({
  updateOne: { filter: { id: recipe.id }, update: { $setOnInsert: recipe }, upsert: true }
})), { ordered: false });

let startersAdded = null;
const addStarters = () => {
  startersAdded ||= Recipe.init().then(() => insertIfMissing(starterRecipes)).catch(error => {
    startersAdded = null;
    throw error;
  });
  return startersAdded;
};

const getRecipes = async () => {
  if (isFallback()) return jsonDb.getRecipes();
  await addStarters();
  return Recipe.find({ expiresAt: null }).sort({ _id: 1 }).select(HIDDEN).lean();
};

const getRecipeById = async (id) => {
  if (isFallback()) return jsonDb.getRecipeById(id);
  await addStarters();
  return Recipe.findOne({ id, expiresAt: null }).select(HIDDEN).lean();
};

const saveRecipe = async (recipe) => {
  if (isFallback()) return jsonDb.saveRecipe(recipe);
  await insertIfMissing([recipe]);
};

// Generated recipes are held for a while, so one can still be favourited or reviewed later
const holdRecipe = async (recipe) => {
  await insertIfMissing([{ ...recipe, expiresAt: new Date(Date.now() + UNKEPT_DAYS * 24 * 60 * 60 * 1000) }]);
};

const keepHeldRecipe = (id) =>
  Recipe.findOneAndUpdate({ id }, { $unset: { expiresAt: 1 } }, { returnDocument: 'after' }).select(HIDDEN).lean();

const addCustomRecipe = async (data) => {
  if (isFallback()) return jsonDb.addCustomRecipe(data);
  for (let attempt = 0; ; attempt += 1) {
    try {
      const recipe = await Recipe.create({
        ...data,
        // Starter recipes are below 1000, built-in and generated ones start at 200000
        id: Math.floor(1000 + Math.random() * 199000),
        image: data.image || DEFAULT_IMAGE,
        summary: data.summary || 'A cozy home-cooked shared recipe.',
        diet: data.diet || 'Vegetarian',
        createdBy: data.createdBy || 'Guest',
        reviews: []
      });
      return getRecipeById(recipe.id);
    } catch (error) {
      if (error.code !== 11000 || attempt >= 4) throw error;
    }
  }
};

const addReview = async (recipeId, { name, rating, comment }) => {
  if (isFallback()) return jsonDb.addReview(recipeId, { name, rating, comment });
  const review = {
    name: String(name || 'Anonymous Chef'),
    rating: parseInt(rating) || 5,
    comment: String(comment || ''),
    date: new Date().toISOString()
  };
  return Recipe.findOneAndUpdate({ id: Number(recipeId) }, { $push: { reviews: review } }, { returnDocument: 'after' }).select(HIDDEN).lean();
};

module.exports = { getRecipes, getRecipeById, saveRecipe, holdRecipe, keepHeldRecipe, addCustomRecipe, addReview };
