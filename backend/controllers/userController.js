const jsonDb = require('../utils/jsonDb');
const User = require('../models/User');
const { hashPassword, verifyPassword, isLegacyHash } = require('../utils/passwords');
const { passwordProblem } = require('../utils/passwordRules');
const { normalizeIdentity, isEmail, isPhone } = require('../utils/identity');
const { startSession, endSession } = require('../utils/sessions');
const { ensureRecipeStored } = require('./recipeController');
const recipeStore = require('../utils/recipeStore');
const { withinLimit, clientIp } = require('../utils/rateLimit');

const MINUTE_MS = 60 * 1000;

const isFallback = () => process.env.USE_JSON_DB !== 'false';

const isFilledString = (value) => typeof value === 'string' && value.trim() !== '';

// The user fields that are safe to send to the browser
const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  emailOrPhone: user.emailOrPhone,
  favorites: user.favorites || [],
  foodInterests: user.foodInterests || [],
  selectedTheme: user.selectedTheme || 'winter'
});

// Shared with the password reset controller
exports.publicUser = publicUser;
exports.isFilledString = isFilledString;

// @desc    Register a new user and log them in
// @route   POST /api/users/register
// @access  Public
exports.registerUser = async (req, res) => {
  const { name, password, foodInterests, selectedTheme } = req.body;
  if (![name, req.body.emailOrPhone, password].every(isFilledString)) {
    return res.status(400).json({ success: false, error: 'Please enter all fields.' });
  }
  const emailOrPhone = normalizeIdentity(req.body.emailOrPhone);
  if (!isEmail(emailOrPhone) && !isPhone(emailOrPhone)) {
    return res.status(400).json({ success: false, error: 'Enter a valid email address or phone number.' });
  }
  const problem = passwordProblem(password);
  if (problem) {
    return res.status(400).json({ success: false, error: problem });
  }

  try {
    if (!(await withinLimit(`register:${clientIp(req)}`, 20, 60 * MINUTE_MS))) {
      return res.status(429).json({ success: false, error: 'Too many new accounts from this connection. Please try again in an hour.' });
    }

    const userData = {
      name,
      emailOrPhone,
      passwordHash: await hashPassword(password),
      foodInterests: foodInterests || [],
      selectedTheme: selectedTheme || 'winter'
    };

    let user;
    if (isFallback()) {
      user = jsonDb.addUser(userData);
      if (user.error) {
        return res.status(400).json({ success: false, error: user.error });
      }
    } else {
      if (await User.findOne({ emailOrPhone })) {
        return res.status(400).json({ success: false, error: 'User with this email or phone already exists.' });
      }
      user = await User.create(userData);
    }

    await startSession(res, user._id);
    res.status(201).json({ success: true, data: publicUser(user) });
  } catch (error) {
    console.error("Register Error:", error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Login user
// @route   POST /api/users/login
// @access  Public
exports.loginUser = async (req, res) => {
  const { password } = req.body;
  if (![req.body.emailOrPhone, password].every(isFilledString)) {
    return res.status(400).json({ success: false, error: 'Please enter credentials.' });
  }
  const emailOrPhone = normalizeIdentity(req.body.emailOrPhone);

  try {
    // Slows down password guessing without letting strangers lock someone else out
    const ip = clientIp(req);
    const isAllowed = await withinLimit(`login:${ip}`, 60, 15 * MINUTE_MS)
      && await withinLimit(`login:${ip}:${emailOrPhone}`, 10, 15 * MINUTE_MS);
    if (!isAllowed) {
      return res.status(429).json({ success: false, error: 'Too many login attempts. Please try again in 15 minutes.' });
    }

    const user = isFallback()
      ? jsonDb.getUserByEmailOrPhone(emailOrPhone)
      : await User.findOne({ emailOrPhone });
    if (!user) {
      return res.status(400).json({ success: false, error: 'User account not found. Please register first.' });
    }
    if (!(await verifyPassword(password, user.passwordHash))) {
      return res.status(400).json({ success: false, error: 'Wrong password. Please try again.' });
    }

    // Move accounts from the old SHA-256 hashes to scrypt as they log in
    if (isLegacyHash(user.passwordHash)) {
      const passwordHash = await hashPassword(password);
      if (isFallback()) {
        jsonDb.updatePasswordHash(user._id, passwordHash);
      } else {
        await User.updateOne({ _id: user._id }, { passwordHash });
      }
    }

    await startSession(res, user._id);
    res.status(200).json({ success: true, data: publicUser(user) });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Log out and end the session
// @route   POST /api/users/logout
// @access  Public
exports.logoutUser = async (req, res) => {
  try {
    await endSession(req, res);
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    console.error("Logout Error:", error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Get the logged-in user
// @route   GET /api/users/me
// @access  Private
exports.getCurrentUser = (req, res) => {
  res.status(200).json({ success: true, data: publicUser(req.user) });
};

// @desc    Update user profile settings (Name, Theme, Interests)
// @route   PUT /api/users/settings
// @access  Private
exports.updateSettings = async (req, res) => {
  const { name, selectedTheme, foodInterests } = req.body;

  try {
    let user;
    if (isFallback()) {
      user = jsonDb.updateUserSettings(req.userId, { name, selectedTheme, foodInterests });
    } else {
      user = req.user;
      if (name !== undefined) user.name = name;
      if (selectedTheme !== undefined) user.selectedTheme = selectedTheme;
      if (foodInterests !== undefined) user.foodInterests = foodInterests;
      await user.save();
    }
    res.status(200).json({ success: true, data: publicUser(user) });
  } catch (error) {
    console.error("Update Settings Error:", error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Toggle recipe favorite status
// @route   POST /api/users/favorite
// @access  Private
exports.toggleUserFavorite = async (req, res) => {
  const { recipeId } = req.body;
  if (!recipeId) {
    return res.status(400).json({ success: false, error: 'Invalid data.' });
  }

  try {
    // Removing an old favourite is always allowed, even if its recipe is gone
    if (!(req.user.favorites || []).includes(recipeId) && !(await ensureRecipeStored(recipeId))) {
      return res.status(404).json({ success: false, error: 'Recipe not found.' });
    }

    if (isFallback()) {
      return res.status(200).json({ success: true, data: jsonDb.toggleFavorite(req.userId, recipeId) });
    }

    const { user } = req;
    const favIndex = user.favorites.indexOf(recipeId);
    if (favIndex === -1) {
      user.favorites.push(recipeId);
    } else {
      user.favorites.splice(favIndex, 1);
    }
    await user.save();
    res.status(200).json({ success: true, data: user.favorites });
  } catch (error) {
    console.error("Toggle Favorite Error:", error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Post a review with star ratings
// @route   POST /api/recipes/:id/review
// @access  Private
exports.postReview = async (req, res) => {
  const recipeId = req.params.id;
  const { name, rating, comment } = req.body;

  if (!rating) {
    return res.status(400).json({ success: false, error: 'Please provide a rating.' });
  }

  try {
    await ensureRecipeStored(recipeId);
    const updatedRecipe = await recipeStore.addReview(recipeId, { name, rating, comment });
    if (!updatedRecipe) {
      return res.status(404).json({ success: false, error: 'Recipe not found.' });
    }
    res.status(200).json({ success: true, data: updatedRecipe });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Share a recipe with everyone
// @route   POST /api/recipes/shared
// @access  Private
exports.createRecipe = async (req, res) => {
  const { title, image, summary, diet, detailedIngredients, instructions } = req.body;

  if (!title || !detailedIngredients || !instructions) {
    return res.status(400).json({ success: false, error: 'Please fill in required fields (Title, Ingredients, Instructions).' });
  }

  try {
    const newRecipe = await recipeStore.addCustomRecipe({
      title,
      image,
      summary,
      diet,
      detailedIngredients,
      instructions,
      createdBy: req.user.name,
      createdById: req.userId
    });
    res.status(201).json({ success: true, data: newRecipe });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};
