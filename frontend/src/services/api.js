import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add JWT token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle 401 errors (token expired)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (email, password, name) => 
    api.post('/auth/register', { email, password, name }),
  
  login: (email, password) => 
    api.post('/auth/login', { email, password }),
  
  getMe: () => 
    api.get('/auth/me')
};

// Devices API
export const devicesAPI = {
  getAll: () => 
    api.get('/devices'),
  
  create: (serial, name, simNumber) => 
    api.post('/devices', { serial, name, simNumber }),
  
  delete: (id) => 
    api.delete(`/devices/${id}`)
};

// Trips / history API
export const tripsAPI = {
  getPositions: (deviceId, { start, end }) =>
    api.get(`/trips/${deviceId}/positions`, {
      params: { start, end }
    }),
  getSummary: (deviceId, { start, end }) =>
    api.get(`/trips/${deviceId}/summary`, {
      params: { start, end }
    })
};

export default api;


