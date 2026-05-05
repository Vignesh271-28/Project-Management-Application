const mongoose = require('mongoose');
const Ticket = require('./backend/server/models/Ticket');
const Task = require('./backend/server/models/Task');
const User = require('./backend/server/models/User');

const fixTickets = async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/project-management'); // Update if different
    console.log('Connected to MongoDB');

    const tickets = await Ticket.find();
    console.log(`Found ${tickets.length} tickets`);

    for (const ticket of tickets) {
      const existingTask = await Task.findOne({ ticketRef: ticket._id });
      if (!existingTask) {
        console.log(`Creating task for ticket: ${ticket.title}`);
        await Task.create({
          title: `[Ticket] ${ticket.title}`,
          description: ticket.description || '',
          type: 'task',
          priority: 'medium',
          status: 'todo',
          assignees: ticket.assignedTo ? [ticket.assignedTo] : [],
          assignedBy: ticket.raisedBy,
          createdBy: ticket.raisedBy,
          isApproved: true,
          approvalStatus: 'approved',
          ticketRef: ticket._id,
        });
      }
    }

    console.log('Done!');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

fixTickets();
