const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const { ApiError } = require('../utils/ApiError');
const { ApiResponse } = require('../utils/ApiResponse');

const getTaskComments = async (req, res, next) => {
  try {
    const comments = await Comment.find({ task: req.params.taskId })
      .populate('author', 'name avatar')
      .populate('mentions', 'name')
      .sort({ createdAt: 1 });

    res.status(200).json(new ApiResponse(200, comments));
  } catch (error) {
    next(error);
  }
};

const createComment = async (req, res, next) => {
  try {
    const { text, taskId, projectId, mentions, parentComment } = req.body;

    if (!text) throw new ApiError(400, 'Comment text is required');

    const comment = await Comment.create({
      text,
      author: req.user._id,
      task: taskId,
      project: projectId,
      mentions: mentions || [],
      parentComment,
    });

    await ActivityLog.create({
      actor: req.user._id,
      project: projectId,
      task: taskId,
      action: 'added a comment',
    });

    // Handle Mentions Notifications & Socket Emission
    const populatedComment = await Comment.findById(comment._id).populate('author', 'name avatar');
    
    // 1. Broadcast the new comment to the project room
    req.app.get('io').to(projectId).emit('new-comment', { taskId, comment: populatedComment });

    if (mentions && mentions.length > 0) {
      for (const userId of mentions) {
        if (userId.toString() === req.user._id.toString()) continue;

        const notification = await Notification.create({
          recipient: userId,
          sender: req.user._id,
          type: 'mentioned',
          message: `${req.user.name} mentioned you in a comment on task: ${taskId}`,
          link: `/projects/${projectId}?tab=tasks&taskId=${taskId}`
        });

        // 2. Emit instant notification to the mentioned user
        req.app.get('io').to(userId.toString()).emit('new-notification', notification);
      }
    }

    res.status(201).json(new ApiResponse(201, populatedComment, 'Comment added successfully'));
  } catch (error) {
    next(error);
  }
};

const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) throw new ApiError(404, 'Comment not found');

    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      throw new ApiError(403, 'Unauthorized to delete this comment');
    }

    await comment.deleteOne();
    res.status(200).json(new ApiResponse(200, null, 'Comment deleted successfully'));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTaskComments,
  createComment,
  deleteComment,
};
