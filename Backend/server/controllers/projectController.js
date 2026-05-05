const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const { ApiError } = require('../utils/ApiError');
const { ApiResponse } = require('../utils/ApiResponse');

const getAllProjects = async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const statusFilter = includeInactive ? {} : { status: { $ne: 'inactive' } };

    const query = req.user.role === 'admin' 
      ? statusFilter
      : {
          $and: [
            statusFilter,
            {
              $or: [
                { owner: req.user._id },
                { 'members.user': req.user._id }
              ]
            }
          ]
        };

    const projects = await Project.find(query)
      .populate('owner', 'name email avatar role')
      .populate('members.user', 'name email avatar role');

    // Calculate progress for each project
    const projectsWithProgress = await Promise.all(projects.map(async (project) => {
      const tasks = await Task.find({ project: project._id });
      const totalTasks = tasks.length;
      const completedTasks = tasks.filter(t => t.status === 'done').length;
      const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
      
      return {
        ...project._doc,
        progress,
        taskCount: totalTasks
      };
    }));

    // --- On-Demand Deadline Alerts ---
    // This triggers when an Admin or Manager fetches the projects list
    if (req.user.role === 'admin' || req.user.role === 'manager') {
      try {
        const today = new Date();
        today.setHours(23, 59, 59, 999); // End of today

        const overdueToNotify = await Project.find({
          status: 'active',
          dueDate: { $lte: today },
          deadlineAlertSent: { $ne: true }
        });

        if (overdueToNotify.length > 0) {
          const admins = await User.find({ role: 'admin' }).select('_id');
          
          for (const p of overdueToNotify) {
            const recipients = new Set([
              p.owner.toString(),
              ...admins.map(a => a._id.toString())
            ]);

            for (const rid of recipients) {
              await Notification.create({
                recipient: rid,
                type: 'deadline_reminder',
                message: `URGENT: Project "${p.title}" deadline has been reached (${p.dueDate.toLocaleDateString()}).`,
                link: `/projects/${p._id}`
              });
            }
            
            p.deadlineAlertSent = true;
            await p.save();
          }
        }
      } catch (alertErr) {
        console.error('Error triggering on-demand alerts:', alertErr);
      }
    }

    res.status(200).json(new ApiResponse(200, projectsWithProgress));
  } catch (error) {
    next(error);
  }
};

const createProject = async (req, res, next) => {
  try {
    const { title, description, priority, startDate, dueDate, tags, owner } = req.body;

    const projectOwner = (req.user.role === 'admin' && owner) ? owner : req.user._id;

    const project = await Project.create({
      title,
      description,
      priority,
      startDate,
      dueDate,
      tags,
      owner: projectOwner,
      members: [{ user: projectOwner, role: 'owner' }]
    });

    // If the creator is different from the owner, add the creator too? 
    // For now, let's just stick to the owner being in members.

    await ActivityLog.create({
      actor: req.user._id,
      project: project._id,
      action: 'created the project',
    });

    const populatedProject = await Project.findById(project._id)
      .populate('owner', 'name email avatar role')
      .populate('members.user', 'name email avatar role');

    res.status(201).json(new ApiResponse(201, populatedProject, 'Project created successfully'));
  } catch (error) {
    next(error);
  }
};

const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email avatar role')
      .populate('members.user', 'name email avatar role');

    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    res.status(200).json(new ApiResponse(200, project));
  } catch (error) {
    next(error);
  }
};

const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) throw new ApiError(404, 'Project not found');

    const isAuthorized = project.owner.toString() === req.user._id.toString() || 
                         ['admin', 'manager'].includes(req.user.role);
    
    if (!isAuthorized) {
      throw new ApiError(403, 'You are not authorized to update this project');
    }

    // Handle owner changes in members list
    let updateData = { ...req.body };
    if (req.body.owner) {
      const projectBefore = await Project.findById(req.params.id);
      if (projectBefore.owner.toString() !== req.body.owner) {
        // Owner is changing. 
        // 1. Remove 'owner' role from old owner (or keep them as member if you want, but user said 'assigned project manager should show')
        // 2. Add/Update new owner in members list
        const members = [...projectBefore.members];
        const newOwnerIndex = members.findIndex(m => m.user.toString() === req.body.owner);
        
        if (newOwnerIndex > -1) {
          members[newOwnerIndex].role = 'owner';
        } else {
          members.push({ user: req.body.owner, role: 'owner' });
        }
        
        updateData.members = members;
      }
    }

    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    await ActivityLog.create({
      actor: req.user._id,
      project: project._id,
      action: 'updated the project details',
    });

    res.status(200).json(new ApiResponse(200, updatedProject, 'Project updated successfully'));
  } catch (error) {
    next(error);
  }
};

const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    if (req.user.role !== 'admin') {
      throw new ApiError(403, 'Only platform administrators can delete projects');
    }

    await project.deleteOne();
    res.status(200).json(new ApiResponse(200, null, 'Project deleted successfully'));
  } catch (error) {
    next(error);
  }
};

const addMember = async (req, res, next) => {
  try {
    const { userId, role } = req.body;
    if (!userId) throw new ApiError(400, 'User ID is required');

    const project = await Project.findById(req.params.id);
    if (!project) throw new ApiError(404, 'Project not found');

    const isAuthorized = project.owner.toString() === req.user._id.toString() || 
                         ['admin', 'manager'].includes(req.user.role);
    
    if (!isAuthorized) {
      throw new ApiError(403, 'Only project owners or managers can add members');
    }

    // Check if user already a member
    const memberExists = project.members.some(m => m.user && m.user.toString() === userId.toString());
    if (memberExists) {
      throw new ApiError(400, 'User is already a member of this project');
    }

    project.members.push({ user: userId, role: role || 'member' });
    await project.save();

    await ActivityLog.create({
      actor: req.user._id,
      project: project._id,
      action: 'added a new member',
      meta: { userId }
    });

    const updatedProject = await Project.findById(project._id)
      .populate('owner', 'name email avatar role')
      .populate('members.user', 'name email avatar role');

    // Notify the user via socket immediately
    req.app.get('io').to(userId.toString()).emit('project-added', updatedProject);

    res.status(200).json(new ApiResponse(200, updatedProject, 'Member added successfully'));
  } catch (error) {
    next(error);
  }
};

const removeMember = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) throw new ApiError(404, 'Project not found');

    const isAuthorized = project.owner.toString() === req.user._id.toString() || 
                         ['admin', 'manager'].includes(req.user.role);
    
    if (!isAuthorized) {
      throw new ApiError(403, 'Only project owners or managers can remove members');
    }

    project.members = project.members.filter(m => m.user.toString() !== req.params.userId);
    await project.save();

    // Notify the user via socket immediately
    req.app.get('io').to(req.params.userId).emit('project-removed', req.params.id);

    res.status(200).json(new ApiResponse(200, project, 'Member removed successfully'));
  } catch (error) {
    next(error);
  }
};

const getActivity = async (req, res, next) => {
  try {
    const activities = await ActivityLog.find({ project: req.params.id })
      .populate('actor', 'name avatar')
      .populate('task', 'title')
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json(new ApiResponse(200, activities));
  } catch (error) {
    next(error);
  }
};

const updateMemberRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const project = await Project.findById(req.params.id);
    if (!project) throw new ApiError(404, 'Project not found');

    const isAuthorized = project.owner.toString() === req.user._id.toString() || 
                         ['admin', 'manager'].includes(req.user.role);
    
    if (!isAuthorized) {
      throw new ApiError(403, 'Only project owners or managers can update member roles');
    }

    const member = project.members.find(m => m.user.toString() === req.params.userId);
    if (!member) throw new ApiError(404, 'Member not found in project');

    member.role = role;
    await project.save();

    res.status(200).json(new ApiResponse(200, project, 'Member role updated successfully'));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProjects,
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  updateMemberRole,
  getActivity,
};
