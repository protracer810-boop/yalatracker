require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');

// Import routes
const authRoutes = require('./routes/auth');
const devicesRoutes = require('./routes/devices');
const gpsRoutes = require('./routes/gps');
const tripsRoutes = require('./routes/trips');

// Initialize Express app
const app = express();
const server = http.createServer(app);

// Initialize Socket.IO with CORS
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Make io available in routes
app.set('io', io);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/devices', devicesRoutes);
app.use('/api/gps', gpsRoutes);
app.use('/api/trips', tripsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    message: 'TracerPro API is running',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    error: 'Endpoint not found'
  });
});

// Socket.IO authentication and room management
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.userId;
    socket.userEmail = decoded.email;
    
    next();
  } catch (error) {
    console.error('Socket authentication error:', error);
    next(new Error('Authentication error: Invalid token'));
  }
});

io.on('connection', (socket) => {
  console.log(`✓ User ${socket.userEmail} connected (Socket ID: ${socket.id})`);

  // Join user-specific room
  const userRoom = `user:${socket.userId}`;
  socket.join(userRoom);
  console.log(`  → Joined room: ${userRoom}`);

  // Send confirmation
  socket.emit('connected', {
    message: 'Connected to TracerPro tracking service',
    userId: socket.userId
  });

  socket.on('disconnect', () => {
    console.log(`✗ User ${socket.userEmail} disconnected`);
  });

  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log('=================================');
  console.log('  TracerPro Backend Server');
  console.log('=================================');
  console.log(`✓ Server running on port ${PORT}`);
  console.log(`✓ API: http://localhost:${PORT}/api`);
  console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('=================================');
});

// Start GT06 TCP listener (Coban/TK trackers) if enabled
try {
  const { createGt06Server } = require('./services/gt06');
  createGt06Server(io);
} catch (e) {
  console.warn('GT06 service not started:', e.message);
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});


