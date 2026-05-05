const Task = require('../models/Task');
const Project = require('../models/Project');
const ActivityLog = require('../models/ActivityLog');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { ApiError } = require('../utils/ApiError');
const { ApiResponse } = require('../utils/ApiResponse');

// Helper: reusable populate chain
const populateTask = (query) =>
  query
    .populate('assignees', 'name avatar')
    .populate('accountable', 'name avatar')
    .populate('createdBy', 'name avatar')
    .populate('assignedBy', 'name avatar'); // ✅ NEW

const getProjectTasks = async (req, res, next) => {
  try {
    const projectId = req.params.id;

    const project = await Project.findById(projectId);
    if (!project) throw new ApiError(404, 'Project not found');

    const isManagerOrOwner =
      project.owner.toString() === req.user._id.toString() ||
      req.user.role === 'admin' ||
      req.user.role === 'manager';

    const isMember =
      isManagerOrOwner ||
      project.members.some((m) => m.user.toString() === req.user._id.toString());

    if (!isMember) {
      throw new ApiError(403, 'You are not authorized to view tasks for this project');
    }

    const query = { project: projectId };
   if (!isManagerOrOwner) {
  query.isApproved = true;   // still hide unapproved/pending requests
}

    const tasks = await populateTask(Task.find(query)).sort({ position: 1 });

    // ✅ Lazy evaluate due date notifications for this user
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfToday = new Date(today.getTime() + 24 * 60 * 60 * 1000);

    for (const task of tasks) {
      if (!task.dueDate || ['done', 'closed'].includes(task.status)) continue;

      const isAssignee = task.assignees?.some(a => a && a._id && a._id.toString() === req.user._id.toString());
      if (!isAssignee) continue;

      const taskDate = new Date(task.dueDate);
      const alreadySent = task.dueDateNotificationsSent?.some(id => id && id.toString() === req.user._id.toString());

      if (taskDate <= endOfToday && !alreadySent) {
        const notification = await Notification.create({
          recipient: req.user._id,
          sender: task.createdBy?._id || req.user._id,
          type: 'deadline_reminder',
          message: `The task "${task.title}" is due today!`,
          link: `/projects/${task.project?._id || task.project}?tab=tasks&taskId=${task._id}`,
        });
        req.app.get('io').to(req.user._id.toString()).emit('new-notification', notification);

        await Task.findByIdAndUpdate(task._id, {
          $addToSet: { dueDateNotificationsSent: req.user._id }
        });
        if (!task.dueDateNotificationsSent) task.dueDateNotificationsSent = [];
        task.dueDateNotificationsSent.push(req.user._id);
      }
    }

    res.status(200).json(new ApiResponse(200, tasks));
  } catch (error) {
    next(error);
  }
};

const createTask = async (req, res, next) => {
  try {
    const { title, description, priority, type, dueDate, assignees, accountable } = req.body;
    const projectId = req.params.id;

    const project = await Project.findById(projectId);
    if (!project) throw new ApiError(404, 'Project not found');

    const isManagerOrOwner =
      project.owner.toString() === req.user._id.toString() ||
      ['admin', 'manager'].includes(req.user.role);

    const isMember =
      isManagerOrOwner ||
      project.members.some((m) => m.user.toString() === req.user._id.toString());

    if (!isMember) {
      throw new ApiError(403, 'You are not authorized to create tasks for this project');
    }

const autoApprove = true;
    let ticketId = null;

    if (autoApprove) {
      if (!project.ticketKey) {
        project.ticketKey =
          project.title
            .split(' ')
            .map((word) => word[0])
            .join('')
            .slice(0, 4)
            .toUpperCase() || 'TASK';
      }
      project.totalTickets = (project.totalTickets || 0) + 1;
      await project.save();
      ticketId = `${project.ticketKey}-${project.totalTickets}`;
    }

    const task = await Task.create({
      title,
      description,
      priority,
      status: req.body.status || 'todo',
      type,
      dueDate,
      assignees,
      accountable,
      project: projectId,
      createdBy: req.user._id,
      // ✅ NEW: track who assigned — set when task is created with assignees
      assignedBy: assignees && assignees.length > 0 ? req.user._id : null,
      ticketId,
      isApproved: autoApprove,
      approvalStatus: autoApprove ? 'approved' : 'pending',
    });

    if (!autoApprove) {
      const managers = project.members.filter((m) => m.role === 'manager').map((m) => m.user);
      const recipients = [...new Set([project.owner, ...managers])];

      for (const recipientId of recipients) {
        if (recipientId.toString() === req.user._id.toString()) continue;
        const notification = await Notification.create({
          recipient: recipientId,
          sender: req.user._id,
          type: 'task_approval_request',
          message: `${req.user.name} requested permission to create a new task: ${title}`,
          link: `/projects/${projectId}?tab=tasks&taskId=${task._id}`,
        });
        req.app.get('io').to(recipientId.toString()).emit('new-notification', notification);
      }
    }

    await ActivityLog.create({
      actor: req.user._id,
      project: projectId,
      task: task._id,
      action: autoApprove ? 'created a new task' : 'requested a new task creation',
      meta: {
        assignees: task.assignees,
        accountable: task.accountable,
        type: 'assignment',
      },
    });

    if (autoApprove && assignees && assignees.length > 0) {
      for (const assigneeId of assignees) {
        if (assigneeId.toString() === req.user._id.toString()) continue;
        const notification = await Notification.create({
          recipient: assigneeId,
          sender: req.user._id,
          type: 'task_assigned',
          message: `assigned you to a new task: ${title}`,
          link: `/projects/${projectId}?tab=tasks&taskId=${task._id}`,
        });
        req.app.get('io').to(assigneeId.toString()).emit('new-notification', notification);
      }
    }

    const populatedTask = await populateTask(Task.findById(task._id));

    res
      .status(201)
      .json(
        new ApiResponse(
          201,
          populatedTask,
          autoApprove ? 'Task created successfully' : 'Task request submitted for approval'
        )
      );
  } catch (error) {
    next(error);
  }
};

const approveTask = async (req, res, next) => {
  try {
    const { status } = req.body;
    const task = await Task.findById(req.params.id);
    if (!task) throw new ApiError(404, 'Task not found');

    const project = await Project.findById(task.project);
    const isManagerOrOwner =
      project.owner.toString() === req.user._id.toString() ||
      ['admin', 'manager'].includes(req.user.role);

    if (!isManagerOrOwner) {
      throw new ApiError(403, 'Only managers or owners can approve task requests');
    }

    if (status === 'approved') {
      task.isApproved = true;
      task.approvalStatus = 'approved';

      if (!task.ticketId) {
        if (!project.ticketKey) {
          project.ticketKey =
            project.title
              .split(' ')
              .map((word) => word[0])
              .join('')
              .slice(0, 4)
              .toUpperCase() || 'TASK';
        }
        project.totalTickets = (project.totalTickets || 0) + 1;
        await project.save();
        task.ticketId = `${project.ticketKey}-${project.totalTickets}`;
      }

      // ✅ NEW: when a manager approves and there are assignees, record who approved/assigned
      if (task.assignees && task.assignees.length > 0) {
        task.assignedBy = req.user._id;
      }
    } else if (status === 'rejected') {
      task.isApproved = false;
      task.approvalStatus = 'rejected';
    }

    await task.save();

    const notification = await Notification.create({
      recipient: task.createdBy,
      sender: req.user._id,
      type: 'task_approved',
      message: `Your task request "${task.title}" has been ${status}`,
      link: `/projects/${task.project}?taskId=${task._id}`,
    });
    req.app.get('io').to(task.createdBy.toString()).emit('new-notification', notification);

    const populatedTask = await populateTask(Task.findById(task._id));

    res.status(200).json(new ApiResponse(200, populatedTask, `Task request ${status}`));
  } catch (error) {
    next(error);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const oldTask = await Task.findById(req.params.id);
    if (!oldTask) throw new ApiError(404, 'Task not found');

    const statusLabels = {
      todo: 'To Do',
      'in-progress': 'In Progress',
      review: 'In Review',
      done: 'Done',
      closed: 'Closed',
    };

    // ✅ UPDATED: Handle assignee changes + track assignedBy
    if (req.body.assignees) {
      const oldAssignees = oldTask.assignees.map((id) => id.toString());
      const newAssignees = req.body.assignees.map((id) => id.toString());

      const added = newAssignees.filter((id) => !oldAssignees.includes(id));
      const removed = oldAssignees.filter((id) => !newAssignees.includes(id));

      if (added.length > 0) {
        // ✅ NEW: update assignedBy whenever new assignees are added
        req.body.assignedBy = req.user._id;

        const addedUsers = await User.find({ _id: { $in: added } });
        for (const user of addedUsers) {
          await Comment.create({
            task: oldTask._id,
            author: req.user._id,
            text: `assigned @${user.name} to this task`,
            isSystem: true,
            type: 'assignment',
          });

          if (user._id.toString() !== req.user._id.toString()) {
            const notification = await Notification.create({
              recipient: user._id,
              sender: req.user._id,
              type: 'task_assigned',
              message: `assigned you to the task: ${oldTask.title}`,
              link: `/projects/${oldTask.project}?tab=tasks&taskId=${oldTask._id}`,
            });
            req.app.get('io').to(user._id.toString()).emit('new-notification', notification);
          }
        }
      }

      if (removed.length > 0) {
        const removedUsers = await User.find({ _id: { $in: removed } });
        for (const user of removedUsers) {
          await Comment.create({
            task: oldTask._id,
            author: req.user._id,
            text: `removed @${user.name} from this task`,
            isSystem: true,
            type: 'assignment_remove',
          });
        }
      }
    }

    if (
      req.body.accountable &&
      req.body.accountable.toString() !== oldTask.accountable?.toString()
    ) {
      const user = await User.findById(req.body.accountable);
      if (user) {
        await Comment.create({
          task: oldTask._id,
          author: req.user._id,
          text: `changed accountable to @${user.name}`,
          isSystem: true,
          type: 'accountable_change',
        });
      }
    }

    if (req.body.status && req.body.status !== oldTask.status) {
      await Comment.create({
        task: oldTask._id,
        author: req.user._id,
        text: `changed status to ${statusLabels[req.body.status] || req.body.status}`,
        isSystem: true,
        type: 'status_change',
      });
    }

    if (req.body.sprint && req.body.sprint.toString() !== oldTask.sprint?.toString()) {
      const Sprint = require('../models/Sprint');
      const sprint = await Sprint.findById(req.body.sprint);
      if (sprint) {
        await Comment.create({
          task: oldTask._id,
          author: req.user._id,
          text: `moved task to sprint: ${sprint.title}`,
          isSystem: true,
          type: 'sprint_change',
        });
      }
    } else if (req.body.hasOwnProperty('sprint') && !req.body.sprint && oldTask.sprint) {
      await Comment.create({
        task: oldTask._id,
        author: req.user._id,
        text: `moved task to Backlog`,
        isSystem: true,
        type: 'sprint_change',
      });
    }

    if (req.body.estimatedHours && req.body.estimatedHours !== oldTask.estimatedHours) {
      await Comment.create({
        task: oldTask._id,
        author: req.user._id,
        text: `updated estimated time to ${req.body.estimatedHours} hours`,
        isSystem: true,
        type: 'estimate_change',
      });
    }

    if (req.body.description && req.body.description !== oldTask.description) {
      await Comment.create({
        task: oldTask._id,
        author: req.user._id,
        text: `updated task description`,
        isSystem: true,
        type: 'description_change',
      });
    }

    const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!task) throw new ApiError(404, 'Task not found');

    let isAuthorized = false;
    let project = null;
    if (task.project) {
      project = await Project.findById(task.project);
      if (project) {
        isAuthorized =
          ['admin', 'manager'].includes(req.user.role) ||
          project.owner.toString() === req.user._id.toString() ||
          project.members.some((m) => m.user.toString() === req.user._id.toString());
      }
    } else {
      // Standalone task
      isAuthorized = 
        task.createdBy.toString() === req.user._id.toString() ||
        task.assignees.some(id => id.toString() === req.user._id.toString()) ||
        ['admin', 'manager'].includes(req.user.role);
    }

    if (!isAuthorized) {
      throw new ApiError(403, 'You are not authorized to update this task');
    }

    if (project && (req.body.assignees || req.body.accountable)) {
      const projectMemberIds = project.members.map((m) => m.user.toString());
      if (project.owner) projectMemberIds.push(project.owner.toString());

      if (req.body.assignees) {
        const areMembers = req.body.assignees.every((id) =>
          projectMemberIds.includes(id.toString())
        );
        if (!areMembers) throw new ApiError(400, 'All assignees must be members of the project');
      }
      if (
        req.body.accountable &&
        !projectMemberIds.includes(req.body.accountable.toString())
      ) {
        throw new ApiError(400, 'Accountable person must be a member of the project');
      }
    }

    await ActivityLog.create({
      actor: req.user._id,
      project: task.project,
      task: task._id,
      action: 'updated the task',
      meta: {
        updatedFields: Object.keys(req.body),
        assignees: task.assignees,
        type: req.body.assignees ? 'assignment' : 'update',
      },
    });

    const populatedTask = await populateTask(Task.findById(task._id));

    res.status(200).json(new ApiResponse(200, populatedTask, 'Task updated successfully'));
  } catch (error) {
    next(error);
  }
};

const updateTaskStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const task = await Task.findByIdAndUpdate(req.params.id, { status }, { new: true });

    if (!task) throw new ApiError(404, 'Task not found');

    const statusLabels = {
      todo: 'To Do',
      'in-progress': 'In Progress',
      review: 'In Review',
      done: 'Done',
      closed: 'Closed',
    };

    await ActivityLog.create({
      actor: req.user._id,
      project: task.project,
      task: task._id,
      action: `changed task status to ${statusLabels[status] || status}`,
    });

    await Comment.create({
      task: task._id,
      author: req.user._id,
      text: `changed task status to ${statusLabels[status] || status}`,
      isSystem: true,
      type: 'status_change',
    });

    const populatedTask = await populateTask(Task.findById(task._id));

    res.status(200).json(new ApiResponse(200, populatedTask, 'Status updated successfully'));
  } catch (error) {
    next(error);
  }
};

const updateTaskPosition = async (req, res, next) => {
  try {
    const { position, status } = req.body;
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { position, status },
      { new: true }
    );

    if (!task) throw new ApiError(404, 'Task not found');

    const populatedTask = await populateTask(Task.findById(task._id));

    res.status(200).json(new ApiResponse(200, populatedTask, 'Position updated successfully'));
  } catch (error) {
    next(error);
  }
};

// ✅ UPDATED: getMyTasks now populates assignedBy + populates assignees for context
const getMyTasks = async (req, res, next) => {
  try {
    // 1. Find all active project IDs the user has access to
    const activeProjects = await Project.find({ status: { $ne: 'inactive' } }).select('_id');
    const activeProjectIds = activeProjects.map(p => p._id);

    // 2. Fetch tasks only for those active projects OR tasks with no project (standalone tickets)
    const tasks = await Task.find({
      $and: [
        { $or: [{ project: { $in: activeProjectIds } }, { project: null }] },
        { $or: [{ assignees: req.user._id }, { accountable: req.user._id }] }
      ]
    })
      .populate('project', 'title')
      .populate('assignees', 'name avatar')
      .populate('accountable', 'name avatar')
      .populate('createdBy', 'name avatar')
      .populate('assignedBy', 'name avatar')
      .sort({ dueDate: 1 });

    // ✅ Lazy evaluate due date notifications for this user
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfToday = new Date(today.getTime() + 24 * 60 * 60 * 1000);

    for (const task of tasks) {
      if (!task.dueDate || ['done', 'closed'].includes(task.status)) continue;

      const taskDate = new Date(task.dueDate);
      const alreadySent = task.dueDateNotificationsSent?.some(id => id && id.toString() === req.user._id.toString());

      // Only alert if they are an assignee (they could be accountable but not assigned)
      const isAssignee = task.assignees?.some(a => a && a._id && a._id.toString() === req.user._id.toString());

      if (isAssignee && taskDate <= endOfToday && !alreadySent) {
        const notification = await Notification.create({
          recipient: req.user._id,
          sender: task.createdBy?._id || req.user._id,
          type: 'deadline_reminder',
          message: `The task "${task.title}" is due today!`,
          link: `/projects/${task.project?._id || task.project}?tab=tasks&taskId=${task._id}`,
        });
        req.app.get('io').to(req.user._id.toString()).emit('new-notification', notification);

        await Task.findByIdAndUpdate(task._id, {
          $addToSet: { dueDateNotificationsSent: req.user._id }
        });
        if (!task.dueDateNotificationsSent) task.dueDateNotificationsSent = [];
        task.dueDateNotificationsSent.push(req.user._id);
      }
    }

    res.status(200).json(new ApiResponse(200, tasks));
  } catch (error) {
    next(error);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) throw new ApiError(404, 'Task not found');

    let isAuthorized = false;
    if (task.project) {
      const project = await Project.findById(task.project);
      if (project) {
        isAuthorized = project.owner?.toString() === req.user._id.toString() || req.user.role === 'admin';
      }
    } else {
      // Standalone task
      isAuthorized = task.createdBy.toString() === req.user._id.toString() || req.user.role === 'admin';
    }

    if (!isAuthorized) {
      throw new ApiError(403, 'Only admins and the task owner can delete this task');
    }

    await Task.findByIdAndDelete(req.params.id);

    await ActivityLog.create({
      actor: req.user._id,
      project: task.project,
      task: task._id,
      action: 'deleted the task',
    });

    res.status(200).json(new ApiResponse(200, null, 'Task deleted successfully'));
  } catch (error) {
    next(error);
  }
};

const getTaskComments = async (req, res, next) => {
  try {
    const comments = await Comment.find({ task: req.params.id })
      .populate('author', 'name avatar')
      .sort({ createdAt: 1 });

    res.status(200).json(new ApiResponse(200, comments));
  } catch (error) {
    next(error);
  }
};

const addComment = async (req, res, next) => {
  try {
    const { text, mentions } = req.body;
    const taskId = req.params.id;

    const task = await Task.findById(taskId);
    if (!task) throw new ApiError(404, 'Task not found');

    const comment = await Comment.create({
      text,
      task: taskId,
      author: req.user._id,
      mentions: mentions || [],
    });

    if (mentions && mentions.length > 0) {
      const notificationPromises = mentions.map(async (userId) => {
        if (userId.toString() === req.user._id.toString()) return null;
        const notification = await Notification.create({
          recipient: userId,
          sender: req.user._id,
          type: 'mentioned',
          message: `mentioned you in a comment on "${task.title}"`,
          link: task.project ? `/projects/${task.project}/board` : `/tasks?taskId=${task._id}`,
        });
        req.app.get('io').to(userId.toString()).emit('new-notification', notification);
        return notification;
      });
      await Promise.all(notificationPromises.filter(Boolean));
    }

    const populatedComment = await comment.populate('author', 'name avatar');
    if (task.project) {
      req.app.get('io').to(task.project.toString()).emit('new-comment', { taskId, comment: populatedComment });
    } else {
      // For standalone tasks, we could emit to specific users or just skip if no project room
      // emitting to task-specific room is also an option if implemented
    }

    res.status(201).json(new ApiResponse(201, populatedComment, 'Comment added successfully'));
  } catch (error) {
    next(error);
  }
};

const addAttachment = async (req, res, next) => {
  try {
    const taskId = req.params.id;
    const task = await Task.findById(taskId);
    if (!task) throw new ApiError(404, 'Task not found');

    if (!req.file) throw new ApiError(400, 'Please upload a file');

    const fileUrl = req.file.path; // Cloudinary URL

    const attachment = {
      name: req.file.originalname,
      url: fileUrl,
      uploadedBy: req.user._id,
    };

    task.attachments.push(attachment);
    await task.save();

    await ActivityLog.create({
      actor: req.user._id,
      project: task.project || null,
      task: task._id,
      action: `uploaded an attachment: ${attachment.name}`,
    });

    await Comment.create({
      task: task._id,
      author: req.user._id,
      text: `uploaded an attachment: ${attachment.name}`,
      isSystem: true,
      type: 'attachment_add',
    });

    res.status(200).json(new ApiResponse(200, task, 'Attachment added successfully'));
  } catch (error) {
    next(error);
  }
};

const removeAttachment = async (req, res, next) => {
  try {
    const { id, attachmentId } = req.params;
    const task = await Task.findById(id);
    if (!task) throw new ApiError(404, 'Task not found');

    task.attachments = task.attachments.filter((a) => a._id.toString() !== attachmentId);
    await task.save();

    await Comment.create({
      task: id,
      author: req.user._id,
      text: `removed an attachment`,
      isSystem: true,
      type: 'attachment_remove',
    });

    res.status(200).json(new ApiResponse(200, task, 'Attachment removed successfully'));
  } catch (error) {
    next(error);
  }
};

const TimeLog = require('../models/TimeLog');

const logTaskTime = async (req, res, next) => {
  try {
    const { hours, date, description } = req.body;
    const taskId = req.params.id;

    if (!hours || hours <= 0) {
      throw new ApiError(400, 'Hours logged must be greater than 0');
    }

    const task = await Task.findById(taskId);
    if (!task) throw new ApiError(404, 'Task not found');

    let isAuthorized = false;
    if (task.project) {
      const project = await Project.findById(task.project);
      if (project) {
        isAuthorized =
          project.owner.toString() === req.user._id.toString() ||
          project.members.some((m) => m.user.toString() === req.user._id.toString()) ||
          ['admin', 'manager'].includes(req.user.role);
      }
    } else {
      // Standalone task - creator, assignee, admin, manager
      isAuthorized = 
        task.createdBy.toString() === req.user._id.toString() ||
        task.assignees.some(id => id.toString() === req.user._id.toString()) ||
        ['admin', 'manager'].includes(req.user.role);
    }

    if (!isAuthorized) {
      throw new ApiError(403, 'You are not authorized to log time for this task');
    }

    const timeLog = await TimeLog.create({
      task: taskId,
      project: task.project,
      user: req.user._id,
      date: date || new Date(),
      hours: Number(hours),
      description,
    });

    task.loggedHours = (task.loggedHours || 0) + Number(hours);
    await task.save();

    await ActivityLog.create({
      actor: req.user._id,
      project: task.project,
      task: task._id,
      action: `logged ${hours} hours of work`,
    });

    await Comment.create({
      task: task._id,
      author: req.user._id,
      text: `logged ${hours} hours of work`,
      isSystem: true,
      type: 'time_log',
    });

    const populatedTask = await populateTask(Task.findById(taskId));

    res.status(201).json(new ApiResponse(201, {
      timeLog,
      task: populatedTask
    }, 'Time logged successfully'));
  } catch (error) {
    next(error);
  }
};

const getTaskTimeLogs = async (req, res, next) => {
  try {
    const isDeveloper = req.user.role === 'developer';
    const query = { task: req.params.id };

    if (isDeveloper) {
      query.user = req.user._id;
    }

    const timeLogs = await TimeLog.find(query)
      .populate('user', 'name avatar')
      .sort({ date: -1, createdAt: -1 });

    res.status(200).json(new ApiResponse(200, timeLogs));
  } catch (error) {
    next(error);
  }
};

const getPaginatedProjectTasks = async (req, res, next) => {
  try {
    const projectId = req.params.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const project = await Project.findById(projectId);
    if (!project) throw new ApiError(404, 'Project not found');

    const isManagerOrOwner =
      project.owner.toString() === req.user._id.toString() ||
      req.user.role === 'admin' ||
      req.user.role === 'manager';

    const isMember =
      isManagerOrOwner ||
      project.members.some((m) => m.user.toString() === req.user._id.toString());

    if (!isMember) {
      throw new ApiError(403, 'You are not authorized to view tasks for this project');
    }

    const query = { project: projectId };
    if (!isManagerOrOwner) {
      query.isApproved = true;
    }

    // Apply filters
    if (req.query.status && req.query.status !== 'all') {
      query.status = req.query.status;
    }
    if (req.query.priority && req.query.priority !== 'all') {
      query.priority = req.query.priority;
    }
    if (req.query.assignee && req.query.assignee !== 'all') {
      query.assignees = req.query.assignee;
    }
    if (req.query.assignedBy && req.query.assignedBy !== 'all') {
      query.assignedBy = req.query.assignedBy;
    }
    if (req.query.search) {
      query.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { ticketId: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    if (req.query.sprint === 'null') {
      query.sprint = null;
    } else if (req.query.sprint) {
      query.sprint = req.query.sprint;
    }

    const totalTasks = await Task.countDocuments(query);
    const totalPages = Math.ceil(totalTasks / limit);

    const tasks = await populateTask(Task.find(query))
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // ✅ Lazy evaluate due date notifications for this user
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfToday = new Date(today.getTime() + 24 * 60 * 60 * 1000);

    for (const task of tasks) {
      if (!task.dueDate || ['done', 'closed'].includes(task.status)) continue;

      const isAssignee = task.assignees?.some(a => a && a._id && a._id.toString() === req.user._id.toString());
      if (!isAssignee) continue;

      const taskDate = new Date(task.dueDate);
      const alreadySent = task.dueDateNotificationsSent?.some(id => id && id.toString() === req.user._id.toString());

      if (taskDate <= endOfToday && !alreadySent) {
        const notification = await Notification.create({
          recipient: req.user._id,
          sender: task.createdBy?._id || req.user._id,
          type: 'deadline_reminder',
          message: `The task "${task.title}" is due today!`,
          link: `/projects/${task.project?._id || task.project}?tab=tasks&taskId=${task._id}`,
        });
        req.app.get('io').to(req.user._id.toString()).emit('new-notification', notification);

        await Task.findByIdAndUpdate(task._id, {
          $addToSet: { dueDateNotificationsSent: req.user._id }
        });
        if (!task.dueDateNotificationsSent) task.dueDateNotificationsSent = [];
        task.dueDateNotificationsSent.push(req.user._id);
      }
    }

    res.status(200).json(new ApiResponse(200, {
      tasks,
      pagination: {
        totalTasks,
        totalPages,
        currentPage: page,
        limit
      }
    }));
  } catch (error) {
    next(error);
  }
};

const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('project', 'title owner members')
      .populate('createdBy', 'name avatar')
      .populate('assignees', 'name avatar')
      .populate('accountable', 'name avatar')
      .populate('assignedBy', 'name avatar')
      .populate('activities.user', 'name avatar')
      .populate('attachments.uploadedBy', 'name');

    if (!task) throw new ApiError(404, 'Task not found');

    let isAuthorized = false;
    
    // 1. Admin/Manager check
    if (['admin', 'manager'].includes(req.user.role)) {
      isAuthorized = true;
    }

    // 2. Project membership check
    if (!isAuthorized && task.project) {
      const isMember = task.project.owner.toString() === req.user._id.toString() ||
        task.project.members.some((m) => m.user.toString() === req.user._id.toString());
      if (isMember) isAuthorized = true;
    }

    // 3. Creator/Assignee check
    if (!isAuthorized) {
      const isPart = task.createdBy._id.toString() === req.user._id.toString() ||
        task.assignees.some(a => a._id.toString() === req.user._id.toString()) ||
        task.accountable?._id.toString() === req.user._id.toString();
      if (isPart) isAuthorized = true;
    }

    // 4. Ticket Raiser check (Crucial for the user request)
    if (!isAuthorized && task.ticketRef) {
      const ticket = await Ticket.findById(task.ticketRef);
      if (ticket && ticket.raisedBy.toString() === req.user._id.toString()) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      throw new ApiError(403, 'You are not authorized to view this task');
    }

    res.status(200).json(new ApiResponse(200, task));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProjectTasks,
  getPaginatedProjectTasks,
  createTask,
  approveTask,
  updateTask,
  updateTaskStatus,
  updateTaskPosition,
  getMyTasks,
  deleteTask,
  getTaskComments,
  addAttachment,
  removeAttachment,
  addComment,
  logTaskTime,
  getTaskTimeLogs,
  getTaskById
};