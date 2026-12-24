const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/requireAuth');
const { registerUser, loginUser, logoutUser, getCurrentUser, toggleUserFavorite, updateSettings } = require('../controllers/userController');
const { forgotPassword, resetPassword } = require('../controllers/passwordResetController');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', requireAuth, getCurrentUser);
router.post('/favorite', requireAuth, toggleUserFavorite);
router.put('/settings', requireAuth, updateSettings);

module.exports = router;
