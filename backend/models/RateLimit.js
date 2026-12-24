const mongoose = require('mongoose');

const RateLimitSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, expires: 0 }
});

module.exports = mongoose.model('RateLimit', RateLimitSchema);
