const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
    select: false,
  },
  avatar: {
    type: String,
    default: '',
  },
  role: {
    type: String,
    enum: ['admin', 'manager', 'developer', 'viewer'],
    default: 'developer',
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  refreshToken: {
    type: String,
    select: false,
  },
  resetPasswordToken: String,
  resetPasswordExpiry: Date,
  lastSeen: {
    type: Date,
    default: Date.now,
  },
  emailPreferences: {
    frequency: {
      type: String,
      enum: ['on', 'off'],
      default: 'on',
    },
    preferredHour: {
      type: Number,
      min: 0,
      max: 23,
      default: 10,
    },
    preferredMinute: {
      type: Number,
      min: 0,
      max: 59,
      default: 0,
    },
    preferredDays: {
      type: [Number],
      default: [0, 1, 2, 3, 4, 5, 6], // Sunday = 0, Saturday = 6
    },
  },
  lastEmailSentAt: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true,
});

// Hash password before saving
userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.generateResetPasswordToken = function() {
  const resetToken = require('crypto').randomBytes(20).toString('hex');

  this.resetPasswordToken = require('crypto')
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  this.resetPasswordExpiry = Date.now() + 30 * 60 * 1000; // 30 minutes

  return resetToken;
};

module.exports = mongoose.model('User', userSchema);
