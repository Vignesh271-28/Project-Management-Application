const Sprint = require('../models/Sprint');
const Task = require('../models/Task');
const { ApiError } = require('../utils/ApiError');
const { ApiResponse } = require('../utils/ApiResponse');

const rolloverSprintTasks = async (projectId, oldSprintId) => {
  // Find a planning sprint to roll into
  const nextSprint = await Sprint.findOne({ 
    project: projectId, 
    status: 'planning' 
  }).sort({ startDate: 1 });

  const targetSprintId = nextSprint ? nextSprint._id : null;

  // 1. Move incomplete tasks (not done or closed) to next sprint or backlog
  await Task.updateMany(
    { 
      sprint: oldSprintId, 
      status: { $nin: ['done', 'closed'] } 
    },
    { sprint: targetSprintId }
  );

  // 2. Move done/closed tasks to backlog (null sprint)
  await Task.updateMany(
    { 
      sprint: oldSprintId, 
      status: { $in: ['done', 'closed'] } 
    },
    { sprint: null }
  );

  return nextSprint;
};

const createSprint = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { title, goal, startDate, endDate } = req.body;

    const sprint = await Sprint.create({
      title,
      goal,
      startDate,
      endDate,
      project: projectId
    });

    res.status(201).json(new ApiResponse(201, sprint, 'Sprint created successfully'));
  } catch (error) {
    next(error);
  }
};

const getProjectSprints = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const now = new Date();

    // Auto-rollover check for active sprints that are past their end date
    const expiredActiveSprints = await Sprint.find({
      project: projectId,
      status: 'active',
      endDate: { $lt: now }
    });

    for (const sprint of expiredActiveSprints) {
      sprint.status = 'completed';
      await sprint.save();
      await rolloverSprintTasks(projectId, sprint._id);
    }

    const sprints = await Sprint.find({ project: projectId }).sort({ startDate: -1 });
    res.status(200).json(new ApiResponse(200, sprints));
  } catch (error) {
    next(error);
  }
};

const updateSprint = async (req, res, next) => {
  try {
    const { id } = req.params;
    const sprint = await Sprint.findByIdAndUpdate(id, req.body, { new: true });
    if (!sprint) throw new ApiError(404, 'Sprint not found');
    res.status(200).json(new ApiResponse(200, sprint, 'Sprint updated successfully'));
  } catch (error) {
    next(error);
  }
};

const startSprint = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Deactivate other active sprints in the same project
    const sprint = await Sprint.findById(id);
    if (!sprint) throw new ApiError(404, 'Sprint not found');

    await Sprint.updateMany(
      { project: sprint.project, status: 'active' },
      { status: 'completed' }
    );

    sprint.status = 'active';
    await sprint.save();

    res.status(200).json(new ApiResponse(200, sprint, 'Sprint started successfully'));
  } catch (error) {
    next(error);
  }
};

const completeSprint = async (req, res, next) => {
  try {
    const { id } = req.params;
    const sprint = await Sprint.findById(id);
    if (!sprint) throw new ApiError(404, 'Sprint not found');

    sprint.status = 'completed';
    await sprint.save();

    // Perform manual rollover
    await rolloverSprintTasks(sprint.project, id);

    res.status(200).json(new ApiResponse(200, sprint, 'Sprint completed successfully'));
  } catch (error) {
    next(error);
  }
};

const deleteSprint = async (req, res, next) => {
  try {
    const { id } = req.params;
    const sprint = await Sprint.findByIdAndDelete(id);
    if (!sprint) throw new ApiError(404, 'Sprint not found');
    
    // Clear sprint field from tasks
    await Task.updateMany({ sprint: id }, { sprint: null });

    res.status(200).json(new ApiResponse(200, null, 'Sprint deleted successfully'));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSprint,
  getProjectSprints,
  updateSprint,
  startSprint,
  completeSprint,
  deleteSprint
};
