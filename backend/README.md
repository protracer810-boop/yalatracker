# TracerPro Backend

GPS vehicle tracking backend with Node.js, Express, SQLite (sqlite3), and Socket.IO.

## Installation

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file by copying the example:
```bash
cp .env.example .env
```

3. Edit `.env` and set your configuration:
```
PORT=5000
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
NODE_ENV=development
```

**Important:** Change `JWT_SECRET` to a strong random string in production!

## Running the Server

### Production mode:
```bash
npm start
```

### Development mode (with auto-reload):
```bash
npm run dev
```

The server will start on `http://localhost:5000` (or the PORT you specified).

## API Endpoints

### Authentication

#### Register User
```bash
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

#### Login
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

Returns JWT token in response.

#### Get Current User
```bash
GET /api/auth/me
Authorization: Bearer <your-jwt-token>
```

### Devices

#### Get All Devices (for logged-in user)
```bash
GET /api/devices
Authorization: Bearer <your-jwt-token>
```

#### Add Device
```bash
POST /api/devices
Authorization: Bearer <your-jwt-token>
Content-Type: application/json

{
  "serial": "ABC123456789",
  "name": "My Car",
  "simNumber": "+1234567890"
}
```

**Important:** Save the `deviceKey` returned in the response! You'll need it to send GPS data from your tracker.

#### Delete Device
```bash
DELETE /api/devices/:id
Authorization: Bearer <your-jwt-token>
```

### GPS Telemetry

#### Send GPS Update (from tracker device)
```bash
POST /api/gps/update
Content-Type: application/json
x-device-key: <device-key-from-device-creation>

{
  "serial": "ABC123456789",
  "ts": "2025-10-12T10:30:00Z",
  "lat": 36.7538,
  "lon": 3.0588,
  "speed": 45.5
}
```

**Response:**
```json
{
  "ok": true,
  "message": "Position recorded successfully",
  "positionId": 123
}
```

## Testing with curl

### 1. Register a user:
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123","name":"Test User"}'
```

### 2. Login and get token:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'
```

Save the `token` from the response.

### 3. Add a device:
```bash
curl -X POST http://localhost:5000/api/devices \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-token>" \
  -d '{"serial":"GPS001","name":"My Car","simNumber":"+1234567890"}'
```

Save the `deviceKey` from the response.

### 4. Send GPS telemetry:
```bash
curl -X POST http://localhost:5000/api/gps/update \
  -H "Content-Type: application/json" \
  -H "x-device-key: <your-device-key>" \
  -d '{"serial":"GPS001","ts":"2025-10-12T10:30:00Z","lat":36.7538,"lon":3.0588,"speed":45.5}'
```

## Configuring Physical GPS Tracker

To connect a real GPS tracker device to this backend:

1. **Add the device** through the API (step 3 above) and save the `deviceKey`
2. **Configure your GPS tracker** to send HTTP POST requests to:
   - URL: `http://your-server-ip:5000/api/gps/update`
   - Method: `POST`
   - Content-Type: `application/json`
   - Headers: `x-device-key: <your-device-key>`
   - Body format:
     ```json
     {
       "serial": "YOUR_DEVICE_SERIAL",
       "ts": "ISO8601_TIMESTAMP",
       "lat": LATITUDE,
       "lon": LONGITUDE,
       "speed": SPEED_IN_KMH
     }
     ```

3. **GPS Tracker Configuration** (typical settings):
   - Server Protocol: HTTP or HTTPS
   - Server Address: Your server IP/domain
   - Server Port: 5000
   - Upload Interval: 10-30 seconds (recommended)
   - APN Settings: Configure based on your SIM card provider

## Socket.IO Real-time Updates

When a GPS update is received, the backend automatically emits a `gps_update` event via Socket.IO to the device owner's room.

Frontend should:
1. Connect to Socket.IO with JWT token
2. Listen for `gps_update` events
3. Update map markers in real-time

## Database

The app uses SQLite with a single file `tracerpro.db` created automatically on first run.

### Tables:
- `users` - User accounts
- `devices` - GPS tracker devices
- `positions` - GPS position history

## Security Notes

- JWT tokens expire after 7 days
- Passwords are hashed with bcrypt (10 rounds)
- Device keys are 32-character random hex strings
- All GPS endpoints validate device keys
- Foreign key constraints ensure data integrity

## Error Handling

All endpoints return JSON in this format:
```json
{
  "ok": true/false,
  "error": "error message if ok=false",
  "... other fields ..."
}
```

HTTP status codes:
- `200` - Success
- `201` - Created
- `400` - Bad request (validation error)
- `401` - Unauthorized (missing/invalid token)
- `403` - Forbidden (invalid device key)
- `404` - Not found
- `500` - Server error

