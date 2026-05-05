const cron = require('node-cron');
const ActivityLog = require('../models/ActivityLog');
const Task = require('../models/Task');
const User = require('../models/User');
const { sendDailySummaryEmail } = require('../utils/emailService');

// ─── Shared email processing logic ──────────────────────────────────────────
const processUserEmails = async (users, now, dedupeMinutes) => {
  for (const user of users) {
    // Deduplication: skip if already sent recently
    if (user.lastEmailSentAt) {
      const minsSinceLastEmail = (now.getTime() - user.lastEmailSentAt.getTime()) / (1000 * 60);
      if (minsSinceLastEmail < dedupeMinutes) {
        console.log(`[Cron] Skipping ${user.email}: Already sent ${Math.round(minsSinceLastEmail)} mins ago (buffer: ${dedupeMinutes} mins).`);
        continue;
      }
    }

    const timeframeStart = user.lastEmailSentAt || new Date(now.getTime() - 24 * 60 * 60 * 1000);
    console.log(`[Cron] Processing summary for ${user.email} (since: ${timeframeStart.toISOString()})...`);

    // Fetch and process activity logs
    const logs = await ActivityLog.find({
      createdAt: { $gte: timeframeStart }
    }).populate('task');

    const newTasksMap = new Map();
    const updatedTasksMap = new Map();

    for (const log of logs) {
      if (!log.task) continue;

      const isNewlyAssigned = log.meta?.type === 'assignment' &&
                              log.meta?.assignees?.some(id => id.toString() === user._id.toString());
      if (isNewlyAssigned) newTasksMap.set(log.task._id.toString(), log.task);

      const isStatusChange = log.action.startsWith('changed task status to');
      const isAssignee = log.task.assignees?.some(id => id.toString() === user._id.toString());
      if (isStatusChange && isAssignee) updatedTasksMap.set(log.task._id.toString(), log.task);
    }

    const newTasks = Array.from(newTasksMap.values());
    const updatedTasks = Array.from(updatedTasksMap.values());

    if (newTasks.length > 0 || updatedTasks.length > 0) {
      for (let t of newTasks) await t.populate('project', 'title');
      for (let t of updatedTasks) await t.populate('project', 'title');

      console.log(`[Cron] Sending summary to ${user.email} (${newTasks.length} new, ${updatedTasks.length} updates)...`);
      try {
        await sendDailySummaryEmail(user, newTasks, updatedTasks);
        user.lastEmailSentAt = now;
        await user.save();
        console.log(`[Cron] ✅ Email sent to ${user.email}`);
      } catch (sendError) {
        console.error(`[Cron] ❌ Failed to send to ${user.email}:`, sendError.message);
      }
    } else {
      console.log(`[Cron] No relevant activity for ${user.email}. Skipping email.`);
    }
  }
};

// ─── Main cron initializer ───────────────────────────────────────────────────
const initDailySummaryCron = () => {
  const isTestMode = process.env.EMAIL_TEST_MODE === 'true';

  if (isTestMode) {
    // ── TEST MODE: runs every 5 minutes, ignores user schedule ──
    console.log('[Cron] 🧪 TEST MODE enabled — emails will be sent every 5 minutes.');
    cron.schedule('*/5 * * * *', async () => {
      const now = new Date();
      console.log(`\n[Cron] ── Heartbeat at ${now.toLocaleTimeString()} ─────────────────`);
      try {
        const users = await User.find({
          // Fetch all users except those who explicitly turned off notifications
          // Note: allows legacy 'daily' frequency values alongside new 'on'
          'emailPreferences.frequency': { $nin: ['off'] }
        });
        console.log(`[Cron] Found ${users.length} eligible user(s).`);
        await processUserEmails(users, now, 4); // 4-min dedupe buffer in test mode
      } catch (error) {
        console.error('[Cron] Error in TEST mode cron:', error);
      }
    });

  } else {
    // ── PRODUCTION MODE: runs every minute, respects user schedule ──
    console.log('[Cron] ✅ PRODUCTION MODE — emails will follow each user\'s schedule.');
    cron.schedule('* * * * *', async () => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const currentDay = now.getDay();

      if (currentMinute === 0) console.log(`[Cron] Hourly heartbeat at ${now.toISOString()}`);

      try {
        const users = await User.find({
          'emailPreferences.frequency': { $nin: ['off'] }
        });

        // Filter users whose scheduled time matches right now
        const dueUsers = users.filter(user => {
          const prefs = user.emailPreferences;
          if (prefs.preferredHour !== currentHour) return false;
          if (prefs.preferredMinute !== undefined && prefs.preferredMinute !== currentMinute) return false;
          if (prefs.preferredDays && !prefs.preferredDays.includes(currentDay)) {
            console.log(`[Cron] Skipping ${user.email}: Today is not a preferred day.`);
            return false;
          }
          return true;
        });

        if (dueUsers.length > 0) {
          console.log(`[Cron] ${dueUsers.length} user(s) due for their scheduled email.`);
          await processUserEmails(dueUsers, now, 10); // 10-min dedupe buffer in production
        }
      } catch (error) {
        console.error('[Cron] Error in PRODUCTION mode cron:', error);
      }
    });
  }
};

module.exports = { initDailySummaryCron };
