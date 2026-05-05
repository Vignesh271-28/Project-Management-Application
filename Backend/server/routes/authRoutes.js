const express = require('express');
const { 
  register, 
  login, 
  logout, 
  refreshAccessToken 
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', protect, logout);
router.post('/refresh-token', refreshAccessToken);

// Forgot/Reset password routes will be added later
// router.post('/forgot-password', forgotPassword);
// router.patch('/reset-password/:token', resetPassword);

module.exports = router;
