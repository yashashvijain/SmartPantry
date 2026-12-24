const mongoose = require('mongoose');

const PantryItemSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: [true, 'User ID is required'],
    index: true,
  },
  name: {
    type: String,
    required: [true, 'Please add an item name'],
    trim: true,
  },
  category: {
    type: String,
    required: [true, 'Please select a category'],
    // 'Produce' and 'Beverages' are the old names of the first two
    enum: ['Fruits & Vegetables', 'Milk, Juice & Liquids', 'Produce', 'Dairy & Eggs', 'Pantry Staples', 'Meat & Seafood', 'Bakery', 'Beverages', 'Spices & Condiments', 'Other'],
    default: 'Other',
  },
  quantity: {
    type: Number,
    required: [true, 'Please add a quantity'],
    min: [0, 'Quantity cannot be negative'],
  },
  unit: {
    type: String,
    default: 'pcs',
  },
  expirationDate: {
    type: Date,
    required: [true, 'Please add an expiration date'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('PantryItem', PantryItemSchema);
