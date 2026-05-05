module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join-project', (projectId) => {
      socket.join(projectId);
      console.log(`User ${socket.id} joined project ${projectId}`);
    });

    socket.on('join-user-room', (userId) => {
      socket.join(userId);
      console.log(`User ${socket.id} joined personal room ${userId}`);
    });

    socket.on('send-message', (data) => {
      // Broadcast to all users in the project room
      io.to(data.projectId).emit('receive-message', data);
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });
};
