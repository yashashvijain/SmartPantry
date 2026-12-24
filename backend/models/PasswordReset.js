const mongoose = require('mongoose');

const PasswordResetSchema = new mongoose.Schema({
  // One live code per user: asking again replaces the last one
  userId: { type: String, required: true, unique: true },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  // MongoDB removes the code once this date passes
  expiresAt: { type: Date, required: true, expires: 0 }
});

module.exports = mongoose.model('PasswordReset', PasswordResetSchema);
