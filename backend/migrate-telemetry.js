// Database migration script to add telemetry fields
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'tracerpro.db'), (err) => {
  if (err) {
    console.error('Error opening database:', err);
    process.exit(1);
  }
});

console.log('Starting database migration for telemetry fields...\n');

const migrations = [
  // Add telemetry columns to positions table
  "ALTER TABLE positions ADD COLUMN battery_level INTEGER",
  "ALTER TABLE positions ADD COLUMN ignition_status TEXT",
  "ALTER TABLE positions ADD COLUMN engine_status TEXT",
  "ALTER TABLE positions ADD COLUMN gsm_signal INTEGER",
  "ALTER TABLE positions ADD COLUMN gps_signal INTEGER",
  "ALTER TABLE positions ADD COLUMN network_status TEXT",
  "ALTER TABLE positions ADD COLUMN altitude REAL",
  "ALTER TABLE positions ADD COLUMN heading REAL",
  "ALTER TABLE positions ADD COLUMN satellites INTEGER",
  
  // Create geofences table
  `CREATE TABLE IF NOT EXISTS geofences (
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
  )`,
  
  // Create alerts table
  `CREATE TABLE IF NOT EXISTS alerts (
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
  )`,
  
  // Create indexes
  "CREATE INDEX IF NOT EXISTS idx_geofences_user_id ON geofences(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_alerts_device_id ON alerts(device_id)"
];

let completed = 0;
let errors = 0;

migrations.forEach((migration, index) => {
  db.run(migration, (err) => {
    if (err) {
      // Ignore "duplicate column" errors (column already exists)
      if (err.message.includes('duplicate column')) {
        console.log(`✓ Column already exists (skipped)`);
      } else {
        console.error(`✗ Migration ${index + 1} failed:`, err.message);
        errors++;
      }
    } else {
      console.log(`✓ Migration ${index + 1} completed`);
    }
    
    completed++;
    
    if (completed === migrations.length) {
      console.log(`\n=================================`);
      console.log(`Migration complete!`);
      console.log(`  Success: ${completed - errors}`);
      console.log(`  Errors: ${errors}`);
      console.log(`=================================\n`);
      
      db.close();
      process.exit(0);
    }
  });
});






