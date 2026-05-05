const express = require('express');
const { 
  getAllProjects,
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  updateMemberRole,
  getActivity
} = require('../controllers/projectController');
const { protect, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getAllProjects);
router.post('/', requireRole('admin', 'manager'), createProject);
router.get('/:id', getProjectById);
router.patch('/:id', updateProject);
router.delete('/:id', requireRole('admin'), deleteProject);

router.post('/:id/members', addMember);
router.patch('/:id/members/:userId', updateMemberRole);
router.delete('/:id/members/:userId', removeMember);

router.get('/:id/activity', getActivity);

module.exports = router;
