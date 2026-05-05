const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Project title is required'],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: ['planning', 'active', 'on-hold', 'completed', 'archived', 'inactive'],
    default: 'planning',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    role: {
      type: String,
      default: 'member',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  }],
  tags: [String],
  startDate: Date,
  dueDate: Date,
  progress: {
    type: Number,
    min: 0,
    max: 100,
    default: 0,
  },
  attachments: [{
    name: String,
    url: String,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  }],
  isArchived: {
    type: Boolean,
    default: false,
  },
  deadlineAlertSent: {
    type: Boolean,
    default: false,
  },
  ticketKey: {
    type: String,
    uppercase: true,
    trim: true
  },
  totalTickets: {
    type: Number,
    default: 0
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Project', projectSchema);
