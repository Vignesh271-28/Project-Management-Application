require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const http = require('http');
const { Server } = require('socket.io');

const connectDB = require('./server/config/db');
const { errorMiddleware } = require('./server/middleware/errorMiddleware');
const { initDailySummaryCron } = require('./server/services/cronService');

// Initialize Cron Jobs
initDailySummaryCron();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  }
});

// Make io accessible in controllers
app.set('io', io);

// Connect to Database
connectDB();

// Ensure public/uploads exists
const fs = require('fs');
const path = require('path');
const uploadsDir = path.join(__dirname, 'public/uploads');
if (!fs.existsSync(uploadsDir)){
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
}));
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));
app.use(express.static('public'));
app.use(cookieParser());
app.use(morgan('dev'));

// Socket.io initialization
require('./server/sockets/socketHandler')(io);

// Routes
app.use('/api/v1/auth', require('./server/routes/authRoutes'));
app.use('/api/v1/users', require('./server/routes/userRoutes'));
app.use('/api/v1/projects', require('./server/routes/projectRoutes'));
app.use('/api/v1/tasks', require('./server/routes/taskRoutes'));
app.use('/api/v1/comments', require('./server/routes/commentRoutes'));
app.use('/api/v1/notifications', require('./server/routes/notificationRoutes'));
app.use('/api/v1/messages', require('./server/routes/messageRoutes'));
app.use('/api/v1/reports', require('./server/routes/reportRoutes'));
app.use('/api/v1/sprints', require('./server/routes/sprintRoutes'));
app.use('/api/v1/tickets', require('./server/routes/ticketRoutes'));


// Error Middleware
app.use(errorMiddleware);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
