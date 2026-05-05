const express = require('express');
const { 
  getProjectTasks,
  getPaginatedProjectTasks,
  createTask,
  updateTask,
  updateTaskStatus,
  updateTaskPosition,
  getMyTasks,
  deleteTask,
  getTaskComments,
  addComment,
  addAttachment,
  removeAttachment,
  approveTask,
  logTaskTime,
  getTaskTimeLogs,
  getTaskById
} = require('../controllers/taskController');
const { protect, requireRole } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

// Time log routes
router.post('/:id/log-time', logTaskTime);
router.get('/:id/time-logs', getTaskTimeLogs);

// Global task routes
router.get('/my-tasks', getMyTasks);

// Project specific task routes (handled via project ID in projectRoutes or here)
router.get('/project/:id', getProjectTasks);
router.get('/project/:id/paginated', getPaginatedProjectTasks);
router.post('/project/:id', createTask);

// Specific task routes
router.get('/:id', getTaskById);
router.patch('/:id/approve', approveTask);
router.patch('/:id', updateTask);
router.patch('/:id/status', updateTaskStatus);
router.patch('/:id/position', updateTaskPosition);
router.delete('/:id', requireRole('admin'), deleteTask);

// Comment routes
router.get('/:id/comments', getTaskComments);
router.post('/:id/comments', addComment);

// Attachment routes
router.post('/:id/attachments', upload.single('file'), addAttachment);
router.delete('/:id/attachments/:attachmentId', removeAttachment);

module.exports = router;
