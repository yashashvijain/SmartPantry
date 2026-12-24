const PantryItem = require('../models/PantryItem');
const jsonDb = require('../utils/jsonDb');

// Helper to check if fallback is active
const isFallback = () => process.env.USE_JSON_DB === 'true';

// Only these fields can be set by a request; the owner always comes from the session
const EDITABLE_FIELDS = ['name', 'category', 'quantity', 'unit', 'expirationDate'];
const pickEditable = (body = {}) =>
  Object.fromEntries(EDITABLE_FIELDS.filter(f => body[f] !== undefined).map(f => [f, body[f]]));

// @desc    Get the logged-in user's pantry items
// @route   GET /api/pantry
// @access  Private
exports.getPantryItems = async (req, res) => {
  try {
    const items = isFallback()
      ? jsonDb.getItems(req.userId)
      : await PantryItem.find({ userId: req.userId }).sort({ expirationDate: 1 });
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Add a pantry item
// @route   POST /api/pantry
// @access  Private
exports.addPantryItem = async (req, res) => {
  try {
    const itemData = { ...pickEditable(req.body), userId: req.userId };
    const item = isFallback() ? jsonDb.addItem(itemData) : await PantryItem.create(itemData);
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, error: messages });
    }
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Update one of the logged-in user's pantry items
// @route   PUT /api/pantry/:id
// @access  Private
exports.updatePantryItem = async (req, res) => {
  try {
    const changes = pickEditable(req.body);
    const item = isFallback()
      ? jsonDb.updateItem(req.userId, req.params.id, changes)
      : await PantryItem.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, changes, {
          returnDocument: 'after',
          runValidators: true,
        });
    if (!item) {
      return res.status(404).json({ success: false, error: 'No item found' });
    }
    res.status(200).json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Delete one of the logged-in user's pantry items
// @route   DELETE /api/pantry/:id
// @access  Private
exports.deletePantryItem = async (req, res) => {
  try {
    const deleted = isFallback()
      ? jsonDb.deleteItem(req.userId, req.params.id)
      : await PantryItem.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'No item found' });
    }
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Get the logged-in user's items expiring within 2 days
// @route   GET /api/pantry/alerts
// @access  Private
exports.getExpirationAlerts = async (req, res) => {
  try {
    const twoDaysLater = new Date();
    twoDaysLater.setDate(twoDaysLater.getDate() + 2);

    const items = isFallback()
      ? jsonDb.getItems(req.userId).filter(item => new Date(item.expirationDate) <= twoDaysLater)
      : await PantryItem.find({
          userId: req.userId,
          expirationDate: { $lte: twoDaysLater }
        }).sort({ expirationDate: 1 });

    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};
