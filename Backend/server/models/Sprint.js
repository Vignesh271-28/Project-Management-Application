const mongoose = require('mongoose');

const sprintSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Sprint title is required'],
    trim: true
  },
  goal: {
    type: String,
    trim: true
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  status: {
    type: String,
    enum: ['planning', 'active', 'completed'],
    default: 'planning'
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'Sprint must belong to a project']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for checking if sprint is current
sprintSchema.virtual('isCurrent').get(function() {
  const now = new Date();
  return this.status === 'active' && now >= this.startDate && now <= this.endDate;
});

module.exports = mongoose.model('Sprint', sprintSchema);
