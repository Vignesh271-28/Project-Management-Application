const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: false,
    default:null
  },
  sprint: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Sprint',
    default: null,
  },
  assignees: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  accountable: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  assignedBy: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'User',
  default: null,
},
  status: {
    type: String,
    enum: ['backlog', 'todo', 'in-progress', 'in-review', 'done', 'closed'],
    default: 'todo',
  },
  isApproved: {
    type: Boolean,
    default: false,
  },
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  type: {
    type: String,
    enum: ['feature', 'bug', 'improvement', 'task', 'epic', 'refactor'],
    default: 'task',
  },
  dueDate: Date,
  dueDateNotificationsSent: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  estimatedHours: {
    type: Number,
    default: 0,
  },
  loggedHours: {
    type: Number,
    default: 0,
  },
  tags: [String],
  attachments: [{
    name: String,
    url: String,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  }],
  dependencies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
  }],
  position: {
    type: Number,
    default: 0,
  },
  isArchived: {
    type: Boolean,
    default: false,
  },
  ticketId: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  ticketRef: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Ticket',
    default: null
  },
  activities: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    action: String,
    details: String,
    createdAt: { type: Date, default: Date.now }
  }],
}, {
  timestamps: true,
});

module.exports = mongoose.model('Task', taskSchema);
