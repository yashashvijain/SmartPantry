const fs = require('fs');
const path = require('path');

const pantryPath = path.join(__dirname, '../data/pantry.json');
const usersPath = path.join(__dirname, '../data/users.json');
const recipesPath = path.join(__dirname, '../data/recipes.json');
const customRecipesPath = path.join(__dirname, '../data/custom_recipes.json');
const { normalizeIdentity } = require('./identity');
const starterRecipes = require('./starterRecipes');
const sessionsPath = path.join(__dirname, '../data/sessions.json');
const resetsPath = path.join(__dirname, '../data/password_resets.json');

// Ensure directory and files exist
const initDbFile = (filePath, defaultData = []) => {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2));
  }
};

const initDb = () => {
  // Init Pantry file
  initDbFile(pantryPath, []);

  // Init Users file
  initDbFile(usersPath, []);

  // Init Sessions file
  initDbFile(sessionsPath, []);

  // Init Password Resets file
  initDbFile(resetsPath, []);

  // Init Custom Recipes file
  initDbFile(customRecipesPath, []);

  // Init Recipes file
  initDbFile(recipesPath, starterRecipes);
};

// --- READ / WRITE UTILS ---
const readFile = (filePath) => {
  initDb();
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
};

const writeFile = (filePath, data) => {
  initDb();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};

// --- PANTRY INTERFACE ---
// Every user's items; used by the daily expiry check
const getAllItems = () => {
  return readFile(pantryPath).sort((a, b) => new Date(a.expirationDate) - new Date(b.expirationDate));
};

const getItems = (userId) => getAllItems().filter(item => item.userId === userId);

const addItem = (itemData) => {
  const items = readFile(pantryPath);
  const newItem = {
    _id: 'item_' + Math.random().toString(36).substr(2, 9),
    userId: itemData.userId,
    name: itemData.name,
    category: itemData.category || 'Other',
    quantity: parseFloat(itemData.quantity) || 1,
    unit: itemData.unit || 'pcs',
    expirationDate: new Date(itemData.expirationDate).toISOString(),
    createdAt: new Date().toISOString()
  };
  items.push(newItem);
  writeFile(pantryPath, items);
  return newItem;
};

const updateItem = (userId, id, updateData) => {
  const items = readFile(pantryPath);
  const index = items.findIndex(item => item._id === id && item.userId === userId);
  if (index === -1) return null;
  items[index] = {
    ...items[index],
    ...updateData,
    quantity: updateData.quantity !== undefined ? parseFloat(updateData.quantity) : items[index].quantity
  };
  writeFile(pantryPath, items);
  return items[index];
};

const deleteItem = (userId, id) => {
  const items = readFile(pantryPath);
  const filtered = items.filter(item => !(item._id === id && item.userId === userId));
  if (filtered.length === items.length) return false;
  writeFile(pantryPath, filtered);
  return true;
};

// --- USERS & AUTH INTERFACE ---
const getUsers = () => readFile(usersPath);

const addUser = (userData) => {
  const users = getUsers();

  if (getUserByEmailOrPhone(userData.emailOrPhone)) return { error: 'User with this email or phone already exists.' };

  const newUser = {
    _id: 'user_' + Math.random().toString(36).substr(2, 9),
    name: userData.name,
    emailOrPhone: userData.emailOrPhone,
    passwordHash: userData.passwordHash,
    favorites: [],
    foodInterests: userData.foodInterests || [],
    selectedTheme: userData.selectedTheme || 'winter'
  };

  users.push(newUser);
  writeFile(usersPath, users);
  return newUser;
};

const getUserByEmailOrPhone = (emailOrPhone) => {
  return getUsers().find(u => normalizeIdentity(u.emailOrPhone) === emailOrPhone);
};

const getUserById = (userId) => getUsers().find(u => u._id === userId);

const updatePasswordHash = (userId, passwordHash) => {
  const users = getUsers();
  const user = users.find(u => u._id === userId);
  if (!user) return;
  user.passwordHash = passwordHash;
  writeFile(usersPath, users);
};

// --- SESSIONS INTERFACE ---
const addSession = (session) => {
  // Drop expired sessions so the file does not grow forever
  const active = readFile(sessionsPath).filter(s => new Date(s.expiresAt) > new Date());
  writeFile(sessionsPath, [...active, session]);
};

const getSession = (tokenHash) => readFile(sessionsPath).find(s => s.tokenHash === tokenHash);

const deleteSession = (tokenHash) => {
  writeFile(sessionsPath, readFile(sessionsPath).filter(s => s.tokenHash !== tokenHash));
};

const deleteUserSessions = (userId) => {
  writeFile(sessionsPath, readFile(sessionsPath).filter(s => s.userId !== userId));
};

// --- PASSWORD RESETS INTERFACE ---
const saveReset = (reset) => {
  const others = readFile(resetsPath).filter(r => r.userId !== reset.userId && new Date(r.expiresAt) > new Date());
  writeFile(resetsPath, [...others, reset]);
};

// Uses up one attempt; returns nothing if there is no live code or no attempts left
const takeResetAttempt = (userId, maxAttempts) => {
  const resets = readFile(resetsPath);
  const reset = resets.find(r => r.userId === userId);
  if (!reset || reset.attempts >= maxAttempts || new Date(reset.expiresAt) <= new Date()) return null;
  reset.attempts += 1;
  writeFile(resetsPath, resets);
  return reset;
};

const deleteReset = (userId, codeHash) => {
  const resets = readFile(resetsPath);
  const remaining = resets.filter(r => !(r.userId === userId && r.codeHash === codeHash));
  if (remaining.length === resets.length) return false;
  writeFile(resetsPath, remaining);
  return true;
};

// Update user settings (Theme, Interests, Name)
const updateUserSettings = (userId, settingsData) => {
  const users = getUsers();
  const index = users.findIndex(u => u._id === userId);
  if (index === -1) return null;

  users[index] = {
    ...users[index],
    name: settingsData.name !== undefined ? settingsData.name : users[index].name,
    selectedTheme: settingsData.selectedTheme !== undefined ? settingsData.selectedTheme : users[index].selectedTheme,
    foodInterests: settingsData.foodInterests !== undefined ? settingsData.foodInterests : users[index].foodInterests
  };

  writeFile(usersPath, users);
  return users[index];
};

// --- FAVORITES INTERFACE ---
const toggleFavorite = (userId, recipeId) => {
  const users = getUsers();
  const index = users.findIndex(u => u._id === userId);
  if (index === -1) return null;

  const user = users[index];
  const favIndex = user.favorites.indexOf(recipeId);

  if (favIndex === -1) {
    user.favorites.push(recipeId);
  } else {
    user.favorites.splice(favIndex, 1);
  }

  users[index] = user;
  writeFile(usersPath, users);
  return user.favorites;
};

// --- RECIPES & REVIEWS INTERFACE ---
const getRecipes = () => readFile(recipesPath);

const getRecipeById = (id) => getRecipes().find(r => r.id === id);

const saveRecipe = (recipe) => {
  writeFile(recipesPath, [...getRecipes(), recipe]);
};

const addCustomRecipe = (recipeData) => {
  const recipes = getRecipes();
  const newRecipe = {
    id: Math.floor(1000 + Math.random() * 9000),
    title: recipeData.title,
    image: recipeData.image || "https://images.unsplash.com/photo-1495521821757-a1efb6729352?auto=format&fit=crop&q=80&w=600",
    usedIngredients: recipeData.usedIngredients || [],
    missedIngredients: recipeData.missedIngredients || [],
    summary: recipeData.summary || "A cozy home-cooked shared recipe.",
    diet: recipeData.diet || "Vegetarian",
    detailedIngredients: recipeData.detailedIngredients || [],
    instructions: recipeData.instructions || [],
    reviews: [],
    createdBy: recipeData.createdBy || "Guest",
    createdById: recipeData.createdById
  };

  recipes.push(newRecipe);
  writeFile(recipesPath, recipes);
  return newRecipe;
};

const addReview = (recipeId, reviewData) => {
  const recipes = getRecipes();
  const index = recipes.findIndex(r => r.id === parseInt(recipeId));
  if (index === -1) return null;

  const newReview = {
    name: reviewData.name || "Anonymous Chef",
    rating: parseInt(reviewData.rating) || 5,
    comment: reviewData.comment || "",
    date: new Date().toISOString()
  };

  recipes[index].reviews = recipes[index].reviews || [];
  recipes[index].reviews.push(newReview);
  writeFile(recipesPath, recipes);
  return recipes[index];
};

// --- CUSTOM RECIPES INTERFACE ---
const getCustomRecipes = (userId) => {
  return readFile(customRecipesPath).filter(r => r.userId === userId);
};

const addUserCustomRecipe = (recipeData) => {
  const customRecipes = readFile(customRecipesPath);
  const newCustomRecipe = {
    _id: 'custom_' + Math.random().toString(36).substr(2, 9),
    userId: recipeData.userId,
    title: recipeData.title,
    cookingTime: parseInt(recipeData.cookingTime) || 30,
    detailedIngredients: recipeData.detailedIngredients || [],
    instructions: recipeData.instructions || [],
    category: recipeData.category || 'Meal',
    isCustomizedVersion: recipeData.isCustomizedVersion || false,
    originalRecipeId: recipeData.originalRecipeId || null,
    createdAt: new Date().toISOString()
  };
  customRecipes.push(newCustomRecipe);
  writeFile(customRecipesPath, customRecipes);
  return newCustomRecipe;
};

const deleteUserCustomRecipe = (userId, id) => {
  const customRecipes = readFile(customRecipesPath);
  const filtered = customRecipes.filter(r => !(r._id === id && r.userId === userId));
  if (filtered.length === customRecipes.length) return false;
  writeFile(customRecipesPath, filtered);
  return true;
};

module.exports = {
  getAllItems,
  getItems,
  addItem,
  updateItem,
  deleteItem,
  getUsers,
  addUser,
  getUserByEmailOrPhone,
  getUserById,
  updatePasswordHash,
  addSession,
  getSession,
  deleteSession,
  deleteUserSessions,
  saveReset,
  takeResetAttempt,
  deleteReset,
  updateUserSettings,
  toggleFavorite,
  getRecipes,
  getRecipeById,
  saveRecipe,
  addCustomRecipe,
  addReview,
  getCustomRecipes,
  addUserCustomRecipe,
  deleteUserCustomRecipe
};
