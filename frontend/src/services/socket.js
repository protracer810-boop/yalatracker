import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socket = null;

export const connectSocket = (token) => {
  if (socket?.connected) {
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: {
      token
    },
    autoConnect: true
  });

  socket.on('connect', () => {
    console.log('✓ Connected to tracking service');
  });

  socket.on('connected', (data) => {
    console.log('✓ Server confirmation:', data.message);
  });

  socket.on('disconnect', () => {
    console.log('✗ Disconnected from tracking service');
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error.message);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;

export const onGPSUpdate = (callback) => {
  if (socket) {
    socket.on('gps_update', callback);
  }
};

export const offGPSUpdate = (callback) => {
  if (socket) {
    socket.off('gps_update', callback);
  }
};






