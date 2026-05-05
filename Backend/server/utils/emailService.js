const transporter = require('../config/email');

const sendDailySummaryEmail = async (user, newTasks, updatedTasks) => {
  const newTaskItems = newTasks.map(t => `<li><strong>${t.title}</strong> (${t.project.title})</li>`).join('');
  const updatedTaskItems = updatedTasks.map(t => `<li><strong>${t.title}</strong>: Status changed to <em>${t.status}</em></li>`).join('');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
      <h2 style="color: #4f46e5;">Automated Task Summary</h2>
      <p>Hello ${user.name},</p>
      <p>Here are your task updates since your last report:</p>
      
      ${newTasks.length > 0 ? `
        <h3 style="color: #059669;">🆕 Newly Assigned Tasks</h3>
        <ul>${newTaskItems}</ul>
      ` : ''}
      
      ${updatedTasks.length > 0 ? `
        <h3 style="color: #2563eb;">🔄 Status Updates</h3>
        <ul>${updatedTaskItems}</ul>
      ` : ''}
      
      <p style="margin-top: 20px;">Keep up the great work!</p>
      <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
      <p style="font-size: 12px; color: #666;">This is an automated summary from your Project Management Tool.</p>
    </div>
  `;

  await transporter.sendMail({
    from: '"ProManager" <noreply@projectmgmt.com>',
    to: user.email,
    subject: `Task Summary - ${new Date().toLocaleDateString()}`,
    html: html
  });
};

module.exports = { sendDailySummaryEmail };
