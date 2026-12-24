const fs = require('fs');
const path = require('path');

const pantryPath = path.join(__dirname, '../data/pantry.json');
const usersPath = path.join(__dirname, '../data/users.json');
const recipesPath = path.join(__dirname, '../data/recipes.json');
const customRecipesPath = path.join(__dirname, '../data/custom_recipes.json');
const { normalizeIdentity } = require('./identity');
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

  // Init Recipes file (A gorgeous mix of regional Indian, seasonal vibe drinks, and international favorites)
  const defaultRecipes = [
    // --- INDIAN DISHES ---
    {
      id: 101,
      title: "Cottage Style Palak Paneer",
      image: "https://images.unsplash.com/photo-1601050690597-df056fb4ce78?auto=format&fit=crop&q=80&w=600",
      usedIngredients: ["spinach", "paneer", "onion"],
      missedIngredients: ["ginger", "garlic", "cream", "butter"],
      summary: "North Indian specialty: Soft fresh cottage cheese cubes cooked in a vibrant, spiced baby spinach gravy.",
      diet: "Vegetarian",
      detailedIngredients: [
        "200g paneer, cubed",
        "1 large bunch fresh baby spinach leaves",
        "1 yellow onion, finely chopped",
        "2 green chilies",
        "1 tbsp ginger-garlic paste",
        "1 tsp cumin seeds",
        "1/2 cup fresh cream",
        "2 tbsp butter",
        "Salt and garam masala to taste"
      ],
      instructions: [
        "Blanch spinach leaves in boiling salted water for 2 minutes, shock in ice water, and blend with green chilies into a smooth puree.",
        "Lightly toast paneer cubes in butter in a pan until slightly golden. Place in warm water to keep soft.",
        "In the same pan, add cumin seeds. When they splutter, sauté chopped onions and ginger-garlic paste until brown.",
        "Add spinach puree and cook for 5 minutes. Stir in the paneer cubes.",
        "Finish with fresh cream, sprinkle garam masala on top, and serve warm with naan."
      ],
      reviews: []
    },
    {
      id: 102,
      title: "Mughlai Butter Chicken",
      image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&q=80&w=600",
      usedIngredients: ["butter", "garlic"],
      missedIngredients: ["chicken", "yogurt", "tomato puree", "cream"],
      summary: "Punjabi classic: Tender roasted chicken pieces simmered in a velvety, rich tomato cream butter gravy.",
      diet: "Non-Vegetarian",
      detailedIngredients: [
        "1 lb chicken thighs, cubed",
        "1 cup thick yogurt",
        "2 tbsp ginger-garlic paste",
        "3 tbsp butter",
        "1 cup tomato purée",
        "1/2 cup heavy cream",
        "Spices (garam masala, kashmiri chili, kasuri methi)"
      ],
      instructions: [
        "Marinate chicken in yogurt, ginger-garlic paste, chili, and salt, then pan-sear until charred.",
        "In a pan, melt butter and cook ginger-garlic paste. Add tomato purée and simmer for 10 minutes.",
        "Blend the sauce until silky smooth, then stir in garam masala, cream, and grilled chicken.",
        "Simmer on low heat for 5 minutes. Crush kasuri methi (dried fenugreek leaves) on top and serve hot."
      ],
      reviews: []
    },
    {
      id: 103,
      title: "Crispy Masala Dosa",
      image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&q=80&w=600",
      usedIngredients: ["potato", "onion"],
      missedIngredients: ["dosa batter", "mustard seeds", "curry leaves", "turmeric"],
      summary: "South Indian classic: Crispy fermented rice crepe rolled around a spiced mustard potato filling.",
      diet: "Vegetarian",
      detailedIngredients: [
        "3 cups fermented dosa rice batter",
        "3 rustic potatoes, boiled and mashed",
        "1 yellow onion, sliced",
        "1 tsp mustard seeds",
        "10 fresh curry leaves",
        "1/2 tsp turmeric powder",
        "2 tbsp oil",
        "Salt to taste"
      ],
      instructions: [
        "Heat oil in a pan, add mustard seeds and curry leaves. When they crackle, sauté onions and green chilies.",
        "Stir in turmeric powder, mashed potatoes, salt, and a splash of water. Mix well to make the dry potato bhaji.",
        "Heat a flat cast-iron tawa. Ladle dosa batter onto the center and spread in thin concentric circles.",
        "Drizzle butter around the edges and cook until crispy and golden brown.",
        "Place potato bhaji in the center, fold the dosa over, and serve hot with coconut chutney and sambar."
      ],
      reviews: []
    },
    {
      id: 104,
      title: "Chowpatty Pav Bhaji",
      image: "https://images.unsplash.com/photo-1601050690597-df056fb4ce78?auto=format&fit=crop&q=80&w=600",
      usedIngredients: ["potato", "butter", "onion"],
      missedIngredients: ["pav bread", "cauliflower", "peas", "pav bhaji masala"],
      summary: "Mumbai street food: A spicy, mashed vegetable curry topped with a dollop of butter, served with soft toasted buns.",
      diet: "Vegetarian",
      detailedIngredients: [
        "3 potatoes, boiled and mashed",
        "1 cup cauliflower florets, boiled",
        "1/2 cup green peas, boiled",
        "1 onion, finely diced",
        "2 tomatoes, finely diced",
        "3 tbsp butter",
        "2 tbsp Pav Bhaji Masala",
        "6 soft Pav buns",
        "Lemon wedges and coriander"
      ],
      instructions: [
        "In a large skillet, melt 2 tablespoons of butter and sauté onions and tomatoes until mushy.",
        "Add boiled vegetables (potatoes, cauliflower, peas) and mash them together in the pan using a potato masher.",
        "Add pav bhaji masala, red chili powder, salt, and water. Let simmer for 10 minutes until thick.",
        "Slice pav buns, toast them in butter on a tawa until warm and soft.",
        "Serve the piping hot bhaji topped with remaining butter, fresh coriander, and chopped onions, alongside toasted pav."
      ],
      reviews: []
    },
    {
      id: 105,
      title: "Bengali Mustard Fish Curry",
      image: "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&q=80&w=600",
      usedIngredients: ["onion"],
      missedIngredients: ["fish fillets", "mustard paste", "turmeric", "mustard oil", "green chilies"],
      summary: "East Indian delicacy: Pan-fried fish fillets cooked in a sharp, aromatic yellow mustard seed gravy.",
      diet: "Non-Vegetarian",
      detailedIngredients: [
        "4 fish steaks (Rohu or Katla)",
        "3 tbsp black and yellow mustard seeds, ground into paste",
        "1 tsp turmeric powder",
        "4 tbsp mustard oil",
        "4 green chilies, slit",
        "1 tsp kalonji (nigella seeds)",
        "Salt to taste"
      ],
      instructions: [
        "Rub fish steaks with salt and turmeric, then shallow-fry in hot mustard oil until golden. Set aside.",
        "In the same oil, temper kalonji and slit green chilies.",
        "Reduce heat, pour in the ground mustard paste mixed with turmeric and water. Bring to a simmer.",
        "Gently slide in the fried fish steaks and cook on medium heat for 6-8 minutes.",
        "Drizzle raw mustard oil on top, cover, and let stand for 2 minutes. Serve hot with steamed rice."
      ],
      reviews: []
    },
    // --- SEASONAL SPECIALS ---
    {
      id: 106,
      title: "Cozy Winter Hot Chocolate",
      image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=80&w=600",
      usedIngredients: ["Organic Whole Milk", "butter"],
      missedIngredients: ["cocoa powder", "chocolate chips", "cinnamon", "marshmallows"],
      summary: "Perfect for winter: A rich, thick, hearth-warmed dark hot chocolate spiced with a pinch of cinnamon.",
      diet: "Vegetarian",
      detailedIngredients: [
        "2 cups whole milk",
        "1/2 cup dark chocolate chips",
        "2 tbsp cocoa powder",
        "1 tbsp brown sugar",
        "A pinch of ground cinnamon",
        "Marshmallows for topping"
      ],
      instructions: [
        "In a small saucepan, heat the whole milk over low heat until warm (do not boil).",
        "Whisk in the cocoa powder, brown sugar, and ground cinnamon until fully dissolved.",
        "Add the dark chocolate chips, stirring constantly until they are melted and the hot chocolate is thick and creamy.",
        "Ladle warm into rustic mugs, top with fluffy marshmallows, and sprinkle with a dash of cinnamon. Enjoy by the fire!"
      ],
      reviews: []
    },
    {
      id: 107,
      title: "Refreshing Summer Iced Coffee",
      image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&q=80&w=600",
      usedIngredients: ["Organic Whole Milk"],
      missedIngredients: ["espresso", "ice cubes", "vanilla syrup"],
      summary: "Perfect for summer: A chilling, frosty whipped espresso poured over ice and sweet cold milk.",
      diet: "Vegetarian",
      detailedIngredients: [
        "2 shots of freshly brewed espresso",
        "1 cup cold milk",
        "1 cup ice cubes",
        "1 tbsp vanilla syrup or sugar"
      ],
      instructions: [
        "Brew the espresso shots and let them cool slightly.",
        "Fill a tall glass to the brim with ice cubes.",
        "Pour vanilla syrup and cold whole milk over the ice.",
        "Slowly pour the espresso shots over the milk to create a beautiful layered look. Stir gently and enjoy!"
      ],
      reviews: []
    },
    {
      id: 108,
      title: "Masala Ginger Chai",
      image: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=600",
      usedIngredients: ["Organic Whole Milk"],
      missedIngredients: ["tea leaves", "ginger", "cardamom", "cloves"],
      summary: "A comforting hearth staple: Fragrant black tea brewed with fresh ginger, cardamom pods, and milk.",
      diet: "Vegetarian",
      detailedIngredients: [
        "1 cup water",
        "1 cup whole milk",
        "2 tsp black tea leaves",
        "1 inch fresh ginger, crushed",
        "2 green cardamom pods, crushed",
        "2 tsp sugar"
      ],
      instructions: [
        "In a saucepan, bring water to a boil with crushed ginger and cardamoms. Let simmer for 2 minutes.",
        "Add tea leaves and simmer for 1 minute until the water turns deep amber.",
        "Pour in the milk and sugar, and bring to a rolling boil.",
        "Let the tea boil up twice, then reduce heat and simmer for another minute.",
        "Strain into hot clay cups and serve with biscuits."
      ],
      reviews: []
    }
  ];
  
  initDbFile(recipesPath, defaultRecipes);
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
