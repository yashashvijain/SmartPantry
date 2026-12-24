const User = require('../models/User');
const jsonDb = require('../utils/jsonDb');
const { getSessionUserId } = require('../utils/sessions');

// Rejects requests without a valid session; sets req.user and req.userId
const requireAuth = async (req, res, next) => {
  try {
    const userId = await getSessionUserId(req);
    const user = userId && (process.env.USE_JSON_DB !== 'false'
      ? jsonDb.getUserById(userId)
      : await User.findById(userId));
    if (!user) {
      return res.status(401).json({ success: false, error: 'Please log in.' });
    }
    req.user = user;
    req.userId = String(user._id);
    next();
  } catch (error) {
    console.error('Auth Error:', error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

module.exports = requireAuth;
