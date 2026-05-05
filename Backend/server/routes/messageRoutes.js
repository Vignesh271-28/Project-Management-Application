const express = require('express');
const { 
  getProjectMessages,
  sendMessage
} = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/:projectId', getProjectMessages);
router.post('/', sendMessage);

module.exports = router;
