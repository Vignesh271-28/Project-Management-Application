const mongoose = require('mongoose');
const net = require('net');

const connectDB = async () => {
  // Diagnostic: Check if Atlas port 27017 is reachable
  const checkPort = (host) => new Promise((resolve) => {
    const socket = new net.Socket();
    const timeout = 3000;
    socket.setTimeout(timeout);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
    socket.once('error', () => { socket.destroy(); resolve(false); });
    socket.connect(27017, host);
  });

  const isReachable = await checkPort('ac-cv6vocw-shard-00-00.netjrds.mongodb.net');
  console.log(`Port 27017 Reachability: ${isReachable ? 'SUCCESS' : 'FAILED (Possible Firewall/ISP Block)'}`);

  try {
    const atlasURI = "mongodb+srv://Vignesh:Vignesh_2004@cv6vocw.netjrds.mongodb.net/project-management?retryWrites=true&w=majority";
    console.log("Attempting modern Atlas connection...");
    const conn = await mongoose.connect(atlasURI, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('--- MongoDB Connection Error ---');
    console.error(`Message: ${error.message}`);
    console.error('--------------------------------');
    process.exit(1);
  }
};

module.exports = connectDB;
