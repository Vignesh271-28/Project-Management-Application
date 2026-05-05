const express = require('express');
const { 
  getProjectStats,
  getTeamWorkload,
  getDashboardSummary,
  getAdminDashboardData,
  getManagerDashboardData,
  getSystemVelocity,
  getProjectDistribution,
  getTimeLogsReport,
  getDetailedTimeLogs,
  deleteDetailedTimeLogs,
  deleteTimeLog
} = require('../controllers/reportController');
const { protect, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/summary', getDashboardSummary);
router.get('/admin-dashboard', requireRole('admin'), getAdminDashboardData);
router.get('/manager-dashboard', requireRole('manager'), getManagerDashboardData);
router.get('/velocity', getSystemVelocity);
router.get('/distribution', getProjectDistribution);
router.get('/time-logs', getTimeLogsReport);
router.get('/project/:id/stats', getProjectStats);
router.get('/team-workload', requireRole('admin', 'manager'), getTeamWorkload);
router.get('/detailed-time-logs', getDetailedTimeLogs);
router.delete('/detailed-time-logs', requireRole('admin'), deleteDetailedTimeLogs);
router.delete('/time-logs/:id', requireRole('admin'), deleteTimeLog);

module.exports = router;
