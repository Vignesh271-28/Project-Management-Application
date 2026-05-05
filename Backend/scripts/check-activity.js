require('dotenv').config();
const mongoose = require('mongoose');
const ActivityLog = require('../server/models/ActivityLog');
const User = require('../server/models/User');

async function checkActivity() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const users = await User.find({ 'emailPreferences.frequency': 'on' });
    console.log('--- Checking ', users.length, ' Users with Notifications ON ---');

    for (const user of users) {
      const timeframeStart = user.lastEmailSentAt || new Date(Date.now() - 24 * 60 * 60 * 1000);
      console.log('User:', user.email, '| Lookback since:', timeframeStart.toISOString());

      const logs = await ActivityLog.find({
        createdAt: { $gte: timeframeStart }
      }).populate('task');

      console.log('  Total new logs found:', logs.length);
      
      const assignedUpdates = logs.filter(log => {
        if (!log.task) return false;
        return log.task.assignees?.some(id => id.toString() === user._id.toString());
      });

      console.log('  Logs assigned to this user:', assignedUpdates.length);
      if (assignedUpdates.length === 0) {
        console.log('  ⚠️ NO ACTIVITY FOUND. This is why no email was sent.');
      }
    }
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkActivity();
