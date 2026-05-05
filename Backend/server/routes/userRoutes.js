const express = require('express');
const { 
  getMe, 
  updateMe, 
  updateAvatar, 
  updatePassword,
  getUserById,
  getAllUsers,
  updateUser,
  deleteUser,
  updateEmailPreferences
} = require('../controllers/userController');
const { protect, requireRole } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect); // Protect all user routes

router.get('/me', getMe);
router.patch('/me', updateMe);
router.patch('/me/avatar', upload.single('avatar'), updateAvatar);
router.patch('/me/password', updatePassword);
router.patch('/me/email-preferences', requireRole('admin', 'manager'), updateEmailPreferences);

router.get('/:id', getUserById);

// User management routes
router.get('/', getAllUsers);
router.patch('/:id', requireRole('admin'), updateUser);
router.delete('/:id', requireRole('admin'), deleteUser);

module.exports = router;
