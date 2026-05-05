const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const { ApiResponse } = require('../utils/ApiResponse');
const { ApiError } = require('../utils/ApiError');

const getProjectStats = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const tasks = await Task.find({ project: id });
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'done').length;
    const inProgressTasks = tasks.filter(t => t.status === 'in-progress').length;
    
    const stats = {
      totalTasks,
      completedTasks,
      inProgressTasks,
      completionRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0
    };

    res.status(200).json(new ApiResponse(200, stats));
  } catch (error) {
    next(error);
  }
};

const getTeamWorkload = async (req, res, next) => {
  try {
    const users = await User.find({ role: { $ne: 'admin' } });
    const workload = await Promise.all(users.map(async (user) => {
      const taskCount = await Task.countDocuments({ 
        assignees: user._id,
        status: { $ne: 'done' } 
      });
      return {
        name: user.name,
        taskCount
      };
    }));

    res.status(200).json(new ApiResponse(200, workload));
  } catch (error) {
    next(error);
  }
};

const getDashboardSummary = async (req, res, next) => {
  try {
    const activeProjects = await Project.find({ status: { $ne: 'inactive' } }).select('_id');
    const activeProjectIds = activeProjects.map(p => p._id);

    const projectCount = await Project.countDocuments();
    const taskCount = await Task.countDocuments({ 
      project: { $in: activeProjectIds },
      status: { $ne: 'done' } 
    });
    const deadlineCount = await Task.countDocuments({ 
      project: { $in: activeProjectIds },
      dueDate: { $exists: true, $ne: null },
      status: { $ne: 'done' }
    });

    const summary = {
      projectCount,
      taskCount,
      deadlineCount,
      alertsCount: 0 // Placeholder for real alerts logic
    };

    res.status(200).json(new ApiResponse(200, summary));
  } catch (error) {
    next(error);
  }
};

const getAdminDashboardData = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeProjectsList = await Project.find({ status: { $ne: 'inactive' } }).select('_id');
    const activeProjectIds = activeProjectsList.map(p => p._id);

    const [
      totalProjects, activeProjects, inactiveProjects,
      totalUsers, managers, developers,
      allTasks,
      recentProjects,
      timeLogs
    ] = await Promise.all([
      Project.countDocuments(),
      Project.countDocuments({ status: 'active' }),
      Project.countDocuments({ status: 'inactive' }),
      User.countDocuments(),
      User.countDocuments({ role: 'manager' }),
      User.countDocuments({ role: 'developer' }),
      Task.find({ project: { $in: activeProjectIds } }).populate('assignees', 'name avatar').populate('project', 'title').lean(),
      Project.find({ status: { $ne: 'inactive' } }).sort({ createdAt: -1 }).limit(5).lean(),
      TimeLog.find({ 
        project: { $in: activeProjectIds },
        date: { $gte: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000) } 
      }).populate('user', 'name').lean()
    ]);

    let completedTasks = 0, pendingTasks = 0, overdueTasks = 0;
    const taskStatusCounts = {};
    const upcomingDeadlines = [];
    const delayedTasks = [];

    allTasks.forEach(task => {
      const status = task.status || 'todo';
      taskStatusCounts[status] = (taskStatusCounts[status] || 0) + 1;

      if (status === 'done' || status === 'closed') {
        completedTasks++;
      } else {
        pendingTasks++;
        if (task.dueDate) {
          const due = new Date(task.dueDate);
          if (due < today) {
            overdueTasks++;
            delayedTasks.push(task);
          } else if (due >= today) {
            upcomingDeadlines.push(task);
          }
        }
      }
    });

    upcomingDeadlines.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    delayedTasks.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    const taskStatusPie = Object.keys(taskStatusCounts).map(key => ({
      name: key, value: taskStatusCounts[key]
    }));

    const devPerformance = {};
    allTasks.forEach(task => {
      if ((task.status === 'done' || task.status === 'closed') && task.assignees) {
        task.assignees.forEach(assignee => {
          if (!devPerformance[assignee._id]) devPerformance[assignee._id] = { name: assignee.name, completed: 0, avatar: assignee.avatar };
          devPerformance[assignee._id].completed++;
        });
      }
    });
    const topDevelopers = Object.values(devPerformance).sort((a, b) => b.completed - a.completed).slice(0, 5);

    const dailyLogs = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      dailyLogs[d] = 0;
    }
    timeLogs.forEach(log => {
      if (!log.date) return;
      const dateStr = new Date(log.date).toISOString().split('T')[0];
      if (dailyLogs[dateStr] !== undefined) {
        dailyLogs[dateStr] += log.hours || 0;
      }
    });
    const dailyWorkLogs = Object.entries(dailyLogs).map(([date, hours]) => ({ name: date, hours }));

    res.status(200).json(new ApiResponse(200, {
      overview: { totalProjects, activeProjects, inactiveProjects, totalUsers, managers, developers, completedTasks, pendingTasks, overdueTasks },
      charts: { taskStatusPie, dailyWorkLogs },
      tables: {
        recentProjects,
        upcomingDeadlines: upcomingDeadlines.slice(0, 5),
        delayedTasks: delayedTasks.slice(0, 5),
        topDevelopers,
        recentlyAssignedTasks: allTasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)
      }
    }));
  } catch (error) {
    next(error);
  }
};

const getManagerDashboardData = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const myProjects = await Project.find({
      status: { $ne: 'inactive' },
      $or: [{ owner: req.user._id }, { 'members.user': req.user._id }]
    }).lean();
    
    const allMyProjectsCount = await Project.countDocuments({
      $or: [{ owner: req.user._id }, { 'members.user': req.user._id }]
    });

    const projectIds = myProjects.map(p => p._id);
    const activeProjectsCount = myProjects.filter(p => p.status === 'active').length;
    
    // myProjects excludes inactive projects, so we need to count them separately
    const inactiveProjectsCount = await Project.countDocuments({
      status: 'inactive',
      $or: [{ owner: req.user._id }, { 'members.user': req.user._id }]
    });

    const allTasks = await Task.find({ project: { $in: projectIds } })
      .populate('assignees', 'name avatar')
      .populate('project', 'title')
      .lean();
    
    const timeLogs = await TimeLog.find({ 
      project: { $in: projectIds },
      date: { $gte: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000) } 
    }).populate('user', 'name').lean();

    const teamMembersSet = new Set();
    myProjects.forEach(p => {
      if (p.owner) teamMembersSet.add(p.owner.toString());
      if (p.members) p.members.forEach(m => teamMembersSet.add(m.user.toString()));
    });
    const teamMembersCount = teamMembersSet.size;

    let completedTasks = 0, pendingTasks = 0, overdueTasks = 0, activeTasks = 0;
    const taskStatusCounts = {};
    const upcomingDeadlines = [];
    const delayedTasks = [];

    allTasks.forEach(task => {
      const status = task.status || 'todo';
      taskStatusCounts[status] = (taskStatusCounts[status] || 0) + 1;

      if (status === 'done' || status === 'closed') {
        completedTasks++;
      } else {
        pendingTasks++;
        if (status === 'in-progress' || status === 'review') activeTasks++;
        
        if (task.dueDate) {
          const due = new Date(task.dueDate);
          if (due < today) {
            overdueTasks++;
            delayedTasks.push(task);
          } else if (due >= today) {
            upcomingDeadlines.push(task);
          }
        }
      }
    });

    upcomingDeadlines.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    delayedTasks.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    const taskStatusPie = Object.keys(taskStatusCounts).map(key => ({
      name: key, value: taskStatusCounts[key]
    }));

    const devPerformance = {};
    const devWorkload = {};

    allTasks.forEach(task => {
      if (task.assignees) {
        task.assignees.forEach(assignee => {
          if (task.status === 'done' || task.status === 'closed') {
            if (!devPerformance[assignee._id]) devPerformance[assignee._id] = { name: assignee.name, completed: 0, avatar: assignee.avatar };
            devPerformance[assignee._id].completed++;
          } else {
            if (!devWorkload[assignee._id]) devWorkload[assignee._id] = { name: assignee.name, pending: 0, avatar: assignee.avatar };
            devWorkload[assignee._id].pending++;
          }
        });
      }
    });
    
    const topDevelopers = Object.values(devPerformance).sort((a, b) => b.completed - a.completed).slice(0, 5);
    const workloadDistribution = Object.values(devWorkload).sort((a, b) => b.pending - a.pending).slice(0, 5);

    const dailyLogs = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      dailyLogs[d] = 0;
    }
    timeLogs.forEach(log => {
      if (!log.date) return;
      const dateStr = new Date(log.date).toISOString().split('T')[0];
      if (dailyLogs[dateStr] !== undefined) {
        dailyLogs[dateStr] += log.hours || 0;
      }
    });
    const dailyWorkLogs = Object.entries(dailyLogs).map(([date, hours]) => ({ name: date, hours }));

    res.status(200).json(new ApiResponse(200, {
      overview: { 
        totalProjects: allMyProjectsCount, 
        activeProjects: activeProjectsCount, 
        inactiveProjects: inactiveProjectsCount,
        activeTasks,
        completedTasks, 
        pendingTasks, 
        overdueTasks,
        teamMembers: teamMembersCount 
      },
      charts: { taskStatusPie, dailyWorkLogs, workloadDistribution },
      tables: {
        recentProjects: myProjects.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
        upcomingDeadlines: upcomingDeadlines.slice(0, 10),
        delayedTasks: delayedTasks.slice(0, 10),
        topDevelopers,
        recentlyAssignedTasks: allTasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)
      }
    }));
  } catch (error) {
    next(error);
  }
};

const getSystemVelocity = async (req, res, next) => {
  try {
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      last7Days.push({
        date,
        name: date.toLocaleDateString('en-US', { weekday: 'short' }),
        tasks: 0
      });
    }

    const startOfRange = last7Days[0].date;
    const completedTasks = await Task.find({
      status: 'done',
      updatedAt: { $gte: startOfRange }
    });

    completedTasks.forEach(task => {
      const taskDate = new Date(task.updatedAt);
      taskDate.setHours(0, 0, 0, 0);
      const day = last7Days.find(d => d.date.getTime() === taskDate.getTime());
      if (day) day.tasks++;
    });

    res.status(200).json(new ApiResponse(200, last7Days));
  } catch (error) {
    next(error);
  }
};

const getProjectDistribution = async (req, res, next) => {
  try {
    const statuses = ['active', 'completed', 'on-hold', 'planning'];
    const total = await Project.countDocuments();
    
    if (total === 0) {
      return res.status(200).json(new ApiResponse(200, []));
    }

    const distribution = await Promise.all(statuses.map(async (status) => {
      const count = await Project.countDocuments({ status });
      return {
        name: status.charAt(0).toUpperCase() + status.slice(1),
        value: Math.round((count / total) * 100),
        color: status === 'active' ? '#3b82f6' : status === 'completed' ? '#10b981' : status === 'on-hold' ? '#f59e0b' : '#6366f1'
      };
    }));

    res.status(200).json(new ApiResponse(200, distribution));
  } catch (error) {
    next(error);
  }
};

const TimeLog = require('../models/TimeLog');

const getTimeLogsReport = async (req, res, next) => {
  try {
    const { userId } = req.query;
    const isDeveloper = req.user.role === 'developer';
    const filter = {};
    
    if (isDeveloper) {
      filter.user = req.user._id;
    } else if (userId) {
      filter.user = userId;
    }

    const timeLogs = await TimeLog.find(filter)
      .populate('user', 'name')
      .populate('project', 'title')
      .populate('task', 'title type');

    // Generate date groupings natively
    const daily = {};
    const weekly = {};
    const monthly = {};

    timeLogs.forEach(log => {
      if (!log.date || !log.hours) return;
      const d = new Date(log.date);
      
      // Daily (YYYY-MM-DD)
      const dayKey = d.toISOString().split('T')[0];
      
      // Monthly (YYYY-MM)
      const monthStr = d.toLocaleString('en-US', { month: 'short' });
      const yearStr = d.getFullYear();
      const monthKey = `${monthStr} ${yearStr}`;

      // Weekly (Year - Week number)
      const firstDayOfYear = new Date(d.getFullYear(), 0, 1);
      const pastDaysOfYear = (d - firstDayOfYear) / 86400000;
      const weekNum = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
      const weekKey = `W${weekNum} ${d.getFullYear()}`;

      daily[dayKey] = (daily[dayKey] || 0) + log.hours;
      weekly[weekKey] = (weekly[weekKey] || 0) + log.hours;
      monthly[monthKey] = (monthly[monthKey] || 0) + log.hours;
    });

    const formatData = (obj) => Object.entries(obj).map(([name, hours]) => ({ name, hours })).sort((a, b) => a.name.localeCompare(b.name));

    res.status(200).json(new ApiResponse(200, {
      daily: formatData(daily),
      weekly: formatData(weekly),
      monthly: formatData(monthly)
    }));
  } catch (error) {
    next(error);
  }
};

const getDetailedTimeLogs = async (req, res, next) => {
  try {
    const { userId, from, to } = req.query;
    const isDeveloper = req.user.role === 'developer';
    const filter = {};
    
    if (isDeveloper) {
      filter.user = req.user._id;
    } else if (userId) {
      filter.user = userId;
    }
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        filter.date.$lte = toDate;
      }
    }

    const logs = await TimeLog.find(filter)
      .populate('user', 'name email avatar role')
      .populate('task', 'title type ticketId')
      .populate('project', 'title')
      .sort({ date: -1 });

    res.status(200).json(new ApiResponse(200, logs));
  } catch (error) {
    next(error);
  }
};

const deleteDetailedTimeLogs = async (req, res, next) => {
  try {
    const { userId, from, to } = req.query;
    
    // Ensure only admin can perform this
    if (req.user.role !== 'admin') {
      throw new ApiError(403, 'Only admins can delete time logs in bulk');
    }

    const filter = {};
    if (userId) filter.user = userId;
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        filter.date.$lte = toDate;
      }
    }

    // Find all logs matching the filter to update tasks
    const logs = await TimeLog.find(filter);
    
    // Group logs by task to update task logged hours in batch if possible, 
    // or just loop and subtract. Since it's a management action, looping is fine.
    for (const log of logs) {
      if (log.task && log.hours) {
        await Task.findByIdAndUpdate(log.task, {
          $inc: { loggedHours: -log.hours }
        });
      }
    }

    const deletedCount = await TimeLog.deleteMany(filter);

    res.status(200).json(new ApiResponse(200, deletedCount, `Successfully deleted ${deletedCount.deletedCount} time log(s)`));
  } catch (error) {
    next(error);
  }
};

const deleteTimeLog = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const timeLog = await TimeLog.findById(id);
    if (!timeLog) {
      throw new ApiError(404, 'Time log not found');
    }

    // Update task logged hours
    if (timeLog.task) {
      await Task.findByIdAndUpdate(timeLog.task, {
        $inc: { loggedHours: -timeLog.hours }
      });
    }

    await TimeLog.findByIdAndDelete(id);

    res.status(200).json(new ApiResponse(200, null, 'Time log deleted successfully'));
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};

