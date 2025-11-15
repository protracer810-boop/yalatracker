# TracerPro Frontend

Modern React-based vehicle tracking dashboard with real-time updates.

## Installation

1. Install dependencies:
```bash
npm install
```

## Running the Application

### Development mode:
```bash
npm run dev
```

The app will start on `http://localhost:5173`

### Production build:
```bash
npm run build
npm run preview
```

## Environment Variables

Create a `.env` file in the frontend directory (optional):

```
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

If not set, defaults to `localhost:5000`.

## Features

### Authentication
- User registration and login
- JWT token-based authentication
- Auto-redirect on token expiry

### Dashboard
- Real-time statistics (total vehicles, online/offline, moving)
- Recent activity feed
- Quick action cards

### Live Map
- Interactive map with OpenStreetMap
- Real-time vehicle markers
- Auto-updating positions via Socket.IO
- Click markers for device details
- Vehicle list sidebar

### Vehicles
- List all registered devices
- View device details (serial, SIM, status, location)
- Delete devices
- Real-time status updates

### Settings
- Add new GPS tracking devices
- Get device key for tracker configuration
- Configuration guide for physical devices
- User profile display

## Technology Stack

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **React Router** - Client-side routing
- **Tailwind CSS** - Styling
- **Leaflet** - Interactive maps
- **Axios** - HTTP client
- **Socket.IO Client** - Real-time updates

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── Layout.jsx          # Main layout with navigation
│   │   └── ProtectedRoute.jsx  # Auth guard for routes
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Map.jsx
│   │   ├── Vehicles.jsx
│   │   └── Settings.jsx
│   ├── services/
│   │   ├── api.js              # Axios instance & API calls
│   │   └── socket.js           # Socket.IO client
│   ├── App.jsx                 # Router configuration
│   ├── main.jsx               # React entry point
│   └── index.css              # Tailwind imports
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

## Usage

1. **Start Backend First**: Make sure the backend server is running on port 5000
2. **Register/Login**: Create an account or login
3. **Add Device**: Go to Settings → Add your GPS tracker device
4. **Configure Tracker**: Use the device key to configure your physical GPS tracker
5. **View Map**: See your vehicles on the live map
6. **Real-time Updates**: Positions update automatically as GPS data arrives

## API Integration

The frontend communicates with the backend API:

- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `GET /api/devices` - Get all devices
- `POST /api/devices` - Add new device
- `DELETE /api/devices/:id` - Delete device

Socket.IO events:
- `connected` - Connection confirmation
- `gps_update` - Real-time GPS position update

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## Notes

- Tokens are stored in localStorage
- Socket connection is established on login
- Map uses OpenStreetMap tiles (no API key needed)
- Responsive design for mobile and desktop






