const express = require('express');
const router = express.Router();
const sprintController = require('../controllers/sprintController');
const { protect, requireRole } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/project/:projectId', requireRole('admin', 'manager'), sprintController.createSprint);
router.get('/project/:projectId', sprintController.getProjectSprints);

router.patch('/:id', requireRole('admin', 'manager'), sprintController.updateSprint);
router.delete('/:id', requireRole('admin', 'manager'), sprintController.deleteSprint);

router.post('/:id/start', requireRole('admin', 'manager'), sprintController.startSprint);
router.post('/:id/complete', requireRole('admin', 'manager'), sprintController.completeSprint);

module.exports = router;
