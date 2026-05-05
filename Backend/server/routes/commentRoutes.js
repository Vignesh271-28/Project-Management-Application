const express = require('express');
const { 
  getTaskComments,
  createComment,
  deleteComment
} = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/task/:taskId', getTaskComments);
router.post('/', createComment);
router.delete('/:id', deleteComment);

module.exports = router;
