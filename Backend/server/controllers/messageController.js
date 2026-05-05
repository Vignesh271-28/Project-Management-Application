const Message = require('../models/Message');
const { ApiResponse } = require('../utils/ApiResponse');

const getProjectMessages = async (req, res, next) => {
  try {
    const messages = await Message.find({ project: req.params.projectId })
      .populate('sender', 'name avatar')
      .sort({ createdAt: 1 })
      .limit(100);

    res.status(200).json(new ApiResponse(200, messages));
  } catch (error) {
    next(error);
  }
};

const sendMessage = async (req, res, next) => {
  try {
    const { content, projectId, attachments } = req.body;

    const message = await Message.create({
      content,
      project: projectId,
      sender: req.user._id,
      attachments,
    });

    // Populate sender info for the response
    await message.populate('sender', 'name avatar');

    // Broadcast the message to the project room
    req.app.get('io').to(projectId.toString()).emit('receive-message', message);

    res.status(201).json(new ApiResponse(201, message, 'Message sent successfully'));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProjectMessages,
  sendMessage,
};
