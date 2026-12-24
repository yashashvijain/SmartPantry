const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
    trim: true
  },
  emailOrPhone: {
    type: String,
    required: [true, 'Please add an email or phone number'],
    unique: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: [true, 'Please add a password hash']
  },
  favorites: {
    type: [Number], // Array of Spoonacular / Local Recipe ID integers
    default: []
  },
  foodInterests: {
    type: [String], // Array of strings (e.g. 🧀 Paneer Lover, 🍝 Continental Pasta, etc.)
    default: []
  },
  selectedTheme: {
    type: String,
    enum: ['winter', 'summer', 'indian', 'western', 'cafe'],
    default: 'winter'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', UserSchema);
