const mongoose = require('mongoose');
const Project = require('../server/models/Project');
const Task = require('../server/models/Task');
const dotenv = require('dotenv');

dotenv.config();

const migrate = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const projects = await Project.find();
    
    for (const project of projects) {
      console.log(`Migrating project: ${project.title}`);
      
      // Setting ticketKey if missing
      if (!project.ticketKey) {
        project.ticketKey = project.title
          .split(' ')
          .map(word => word[0])
          .join('')
          .slice(0, 4)
          .toUpperCase() || 'TASK';
      }

      const tasks = await Task.find({ project: project._id, ticketId: { $exists: false } }).sort({ createdAt: 1 });
      
      let counter = project.totalTickets || 0;
      
      for (const task of tasks) {
        counter++;
        task.ticketId = `${project.ticketKey}-${counter}`;
        await task.save();
        console.log(`Assigned ID ${task.ticketId} to task: ${task.title}`);
      }

      project.totalTickets = counter;
      await project.save();
    }

    console.log('Migration completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
};

migrate();
