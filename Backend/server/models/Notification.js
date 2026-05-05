const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  type: {
    type: String,
    enum: [
      'task_assigned', 
      'comment_added', 
      'mentioned', 
      'project_invite', 
      'deadline_reminder', 
      'status_changed',
      'task_approval_request',
      'task_approved',
      'ticket_raised',    
    'ticket_updated',
    ],
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  link: String,
  isRead: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: { createdAt: true, updatedAt: false },
});

module.exports = mongoose.model('Notification', notificationSchema);
