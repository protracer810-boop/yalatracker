const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Initialize SQLite database
const db = new sqlite3.Database(path.join(__dirname, 'tracerpro.db'), (err) => {
  if (err) {
    console.error('Error opening database:', err);
  }
});

// Enable foreign keys
db.run('PRAGMA foreign_keys = ON');

// Create tables
const initDB = () => {
  db.serialize(() => {
    // Users table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        name TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Devices table
    db.run(`
      CREATE TABLE IF NOT EXISTS devices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        serial TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        sim_number TEXT,
        device_key TEXT NOT NULL,
        status TEXT DEFAULT 'offline',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Positions table with extended telemetry
    db.run(`
      CREATE TABLE IF NOT EXISTS positions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        device_id INTEGER NOT NULL,
        timestamp DATETIME NOT NULL,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        speed REAL DEFAULT 0,
        battery_level INTEGER,
        ignition_status TEXT,
        engine_status TEXT,
        gsm_signal INTEGER,
        gps_signal INTEGER,
        network_status TEXT,
        altitude REAL,
        heading REAL,
        satellites INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
      )
    `);

    // Geofences table
    db.run(`
      CREATE TABLE IF NOT EXISTS geofences (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        type TEXT DEFAULT 'circle',
        center_lat REAL,
        center_lon REAL,
        radius REAL,
        polygon_coords TEXT,
        active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Alerts table
    db.run(`
      CREATE TABLE IF NOT EXISTS alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        device_id INTEGER NOT NULL,
        geofence_id INTEGER,
        alert_type TEXT NOT NULL,
        message TEXT NOT NULL,
        latitude REAL,
        longitude REAL,
        acknowledged INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE,
        FOREIGN KEY (geofence_id) REFERENCES geofences(id) ON DELETE SET NULL
      )
    `);

    // Create indexes for better performance
    db.run(`CREATE INDEX IF NOT EXISTS idx_devices_user_id ON devices(user_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_devices_serial ON devices(serial)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_positions_device_id ON positions(device_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_positions_timestamp ON positions(timestamp)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_geofences_user_id ON geofences(user_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_alerts_device_id ON alerts(device_id)`);

    console.log('✓ Database initialized successfully');
  });
};

// Initialize database on module load
initDB();

module.exports = db;

