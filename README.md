# TracerPro - Vehicle Tracking System

A professional, full-stack GPS vehicle tracking web application with real-time updates. Track your vehicles like Traccar, with a modern, clean interface.

![Status](https://img.shields.io/badge/status-ready-green) ![License](https://img.shields.io/badge/license-MIT-blue)

## 🚀 Features

- **Real-time GPS Tracking** - Live vehicle positions on interactive maps
- **User Authentication** - Secure JWT-based login system
- **Device Management** - Add, view, and manage GPS tracker devices
- **Socket.IO Integration** - Instant position updates without page refresh
- **Interactive Maps** - Leaflet + OpenStreetMap (no API key required)
- **Responsive Design** - Works on desktop, tablet, and mobile
- **Clean Dashboard** - Statistics, recent activity, and quick actions
- **Professional UI** - Modern design with Tailwind CSS

## 📋 Technology Stack

### Backend
- Node.js + Express
- SQLite (better-sqlite3)
- JWT Authentication
- Socket.IO for real-time updates
- bcryptjs for password hashing

### Frontend
- React 18 + Vite
- Tailwind CSS
- React Router
- Leaflet + React-Leaflet
- Axios + Socket.IO Client

## 📦 Installation

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Quick Start

1. **Clone or navigate to the project**
```bash
cd tracerPro
```

2. **Install Backend Dependencies**
```bash
cd backend
npm install
```

3. **Configure Backend Environment**

Create `backend/.env` file:
```env
PORT=5000
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

**⚠️ Important:** Change `JWT_SECRET` to a strong random string in production!

4. **Install Frontend Dependencies**
```bash
cd ../frontend
npm install
```

5. **Start Backend Server** (in `backend/` directory)
```bash
npm start
```

Server will run on `http://localhost:5000`

6. **Start Frontend** (in new terminal, in `frontend/` directory)
```bash
npm run dev
```

Frontend will run on `http://localhost:5173`

7. **Open your browser**
```
http://localhost:5173
```

## 🎯 Usage Guide

### 1. Create an Account
- Go to `http://localhost:5173`
- Click "Sign up" and register
- Login with your credentials

### 2. Add a GPS Device
- Navigate to **Settings**
- Fill in the device form:
  - **Serial/IMEI**: Unique identifier of your GPS tracker
  - **Name**: Friendly name (e.g., "My Car")
  - **SIM Number**: Phone number (optional)
- Click **Add Device**
- **Save the Device Key** - you'll need it to configure your tracker!

### 3. Configure Your Physical GPS Tracker

**Option A) HTTP POST Devices:**
```
URL: http://your-server-ip:5000/api/gps/update
Method: POST
Content-Type: application/json
Header: x-device-key: YOUR_DEVICE_KEY
```

**Option B) GT06 Protocol Devices (Coban TK303G, TK103, etc.):**
```
Protocol: GT06 (TCP binary protocol)
Server IP: your-server-ip
Port: 5023
APN: Configure via SMS (see Settings page for details)
Mode: GPRS enabled

⚠️ IMPORTANT: TK303G uses GT06 protocol, NOT HTTP POST!
Configure via SMS commands (see Settings → TK303G Configuration Guide)
```

**JSON Body Format:**
```json
{
  "serial": "GPS123456789",
  "ts": "2025-10-12T10:30:00Z",
  "lat": 36.7538,
  "lon": 3.0588,
  "speed": 45.5
}
```

### 4. Test with curl (Before Configuring Real Device)

```bash
curl -X POST http://localhost:5000/api/gps/update \
  -H "Content-Type: application/json" \
  -H "x-device-key: YOUR_DEVICE_KEY" \
  -d '{
    "serial": "GPS123456789",
    "ts": "2025-10-12T10:30:00Z",
    "lat": 36.7538,
    "lon": 3.0588,
    "speed": 45.5
  }'
```

### 5. View Real-time Tracking
- Go to **Live Map** to see all devices
- Positions update automatically when GPS data arrives
- Click markers for device details

## 📱 Compatible GPS Trackers

This system supports two protocols:

### HTTP POST Protocol:
- **Teltonika** (FMB, FMC series)
- **Queclink** (GV, GL series)
- **Jimi** (JM-VL03, JM-LL301)
- Any tracker supporting custom HTTP POST with headers

### GT06 Protocol (TCP Binary):
- **Coban TK303G** ✅ (Primary support - fully tested)
- **Coban TK103, TK102** and clones
- **Concox** (GT06, GT02, GT06N)
- Most Chinese GPS trackers using GT06 protocol

**Note:** Coban TK303G uses GT06 protocol (TCP port 5023), NOT HTTP POST. See Settings page for detailed configuration instructions.

## 🗂️ Project Structure

```
tracerPro/
├── backend/
│   ├── server.js              # Express server + Socket.IO
│   ├── db.js                  # SQLite database initialization
│   ├── models.js              # Database operations
│   ├── middleware/
│   │   └── auth.js            # JWT authentication middleware
│   ├── routes/
│   │   ├── auth.js            # Authentication routes
│   │   ├── devices.js         # Device management routes
│   │   └── gps.js             # GPS telemetry endpoint
│   ├── package.json
│   ├── .env                   # Environment variables (create this)
│   └── README.md
│
├── frontend/
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── pages/             # Page components
│   │   ├── services/          # API & Socket services
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── README.md
│
└── README.md                  # This file
```

## 🔒 Security Notes

- JWT tokens expire after 7 days
- Passwords are hashed with bcrypt (10 rounds)
- Device keys are 32-character random hex strings
- All GPS endpoints validate device keys before accepting data
- CORS enabled for frontend-backend communication
- Use HTTPS in production!

## 🌐 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)

### Devices
- `GET /api/devices` - Get all user devices (protected)
- `POST /api/devices` - Add new device (protected)
- `DELETE /api/devices/:id` - Delete device (protected)

### GPS Telemetry
- `POST /api/gps/update` - Receive GPS data (requires device key)

### Health
- `GET /api/health` - Server health check

## 🔧 Development

### Backend Development Mode (auto-reload)
```bash
cd backend
npm run dev
```

### Frontend Development Mode (hot reload)
```bash
cd frontend
npm run dev
```

## 📊 Database

SQLite database (`backend/tracerpro.db`) is created automatically on first run.

**Tables:**
- `users` - User accounts
- `devices` - GPS tracker devices
- `positions` - GPS position history

## 🚢 Production Deployment

### Backend
1. Set `NODE_ENV=production` in `.env`
2. Use a strong `JWT_SECRET` (min 32 characters)
3. Use a process manager (PM2, systemd)
4. Set up HTTPS reverse proxy (nginx, Apache)
5. Configure firewall to allow port 5000

### Frontend
1. Build production assets:
   ```bash
   npm run build
   ```
2. Serve `dist/` folder with nginx/Apache or static hosting
3. Update `VITE_API_URL` to your production backend URL

### Recommended: Use PM2
```bash
npm install -g pm2

# Backend
cd backend
pm2 start server.js --name tracerpro-backend

# Check status
pm2 status
pm2 logs tracerpro-backend
```

## 🐛 Troubleshooting

### Backend won't start
- Check if port 5000 is available
- Verify `.env` file exists and is valid
- Check Node.js version (v16+)

### Frontend can't connect to backend
- Verify backend is running on port 5000
- Check browser console for CORS errors
- Verify `VITE_API_URL` in frontend `.env`

### GPS data not appearing
- Verify device key is correct
- Check backend logs for incoming requests
- Test with curl command first
- Verify GPS tracker HTTP POST configuration

### Map not loading
- Check browser console for errors
- Verify internet connection (OSM tiles require internet)
- Clear browser cache

## 📝 License

MIT License - feel free to use for personal or commercial projects.

## 🤝 Contributing

This is a minimal, production-ready GPS tracking system. Feel free to extend it with:
- Geofencing alerts
- Route history and playback
- Multi-tenant support
- Email/SMS notifications
- Export to CSV/PDF reports
- Speed limit alerts

## 📧 Support

For issues or questions about GPS tracker configuration, please refer to your device's manual or the Settings page in the app for detailed configuration instructions.

## ✅ Testing Checklist

- [x] User registration and login
- [x] Add GPS device
- [x] Receive GPS telemetry via HTTP POST
- [x] Real-time position updates via Socket.IO
- [x] Interactive map with markers
- [x] Device list and management
- [x] Responsive UI

---

**Built with ❤️ for reliable vehicle tracking**

*TracerPro - Track smarter, not harder.*
