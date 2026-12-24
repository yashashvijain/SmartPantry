const mongoose = require('mongoose');

const SessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  // MongoDB removes the session once this date passes
  expiresAt: { type: Date, required: true, expires: 0 }
});

module.exports = mongoose.model('Session', SessionSchema);
