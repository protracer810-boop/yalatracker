const db = require('./db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

// User operations
const createUser = (email, password, name = '') => {
  return new Promise((resolve, reject) => {
    const hashedPassword = bcrypt.hashSync(password, 10);
    db.run('INSERT INTO users (email, password, name) VALUES (?, ?, ?)', 
      [email, hashedPassword, name], 
      function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      }
    );
  });
};

const findUserByEmail = (email) => {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const findUserById = (id) => {
  return new Promise((resolve, reject) => {
    db.get('SELECT id, email, name, created_at FROM users WHERE id = ?', [id], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const verifyPassword = (plainPassword, hashedPassword) => {
  return bcrypt.compareSync(plainPassword, hashedPassword);
};

// Device operations
const createDevice = (userId, serial, name, simNumber = '') => {
  return new Promise((resolve, reject) => {
    const deviceKey = crypto.randomBytes(16).toString('hex');
    
    db.run(
      'INSERT INTO devices (user_id, serial, name, sim_number, device_key) VALUES (?, ?, ?, ?, ?)',
      [userId, serial, name, simNumber, deviceKey],
      function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, deviceKey });
      }
    );
  });
};

const findDeviceBySerial = (serial) => {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM devices WHERE serial = ?', [serial], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const findDeviceById = (id) => {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM devices WHERE id = ?', [id], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const getDevicesByUser = (userId) => {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT 
        d.id, 
        d.serial, 
        d.name, 
        d.sim_number, 
        d.status, 
        d.created_at,
        p.timestamp as last_update,
        p.latitude as last_lat,
        p.longitude as last_lon,
        p.speed as last_speed,
        p.battery_level,
        p.ignition_status,
        p.engine_status,
        p.gsm_signal,
        p.gps_signal,
        p.network_status,
        p.altitude,
        p.heading,
        p.satellites
      FROM devices d
      LEFT JOIN (
        SELECT device_id, timestamp, latitude, longitude, speed, battery_level,
               ignition_status, engine_status, gsm_signal, gps_signal, 
               network_status, altitude, heading, satellites
        FROM positions
        WHERE (device_id, timestamp) IN (
          SELECT device_id, MAX(timestamp)
          FROM positions
          GROUP BY device_id
        )
      ) p ON d.id = p.device_id
      WHERE d.user_id = ?
      ORDER BY d.created_at DESC
    `;
    
    db.all(query, [userId], (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
};

const updateDeviceStatus = (deviceId, status) => {
  return new Promise((resolve, reject) => {
    db.run('UPDATE devices SET status = ? WHERE id = ?', [status, deviceId], (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
};

const deleteDevice = (deviceId, userId) => {
  return new Promise((resolve, reject) => {
    db.run('DELETE FROM devices WHERE id = ? AND user_id = ?', [deviceId, userId], function(err) {
      if (err) reject(err);
      else resolve(this.changes > 0);
    });
  });
};

// Position operations
const insertPosition = (deviceId, timestamp, latitude, longitude, speed = 0, telemetry = {}) => {
  return new Promise((resolve, reject) => {
    const {
      battery_level,
      ignition_status,
      engine_status,
      gsm_signal,
      gps_signal,
      network_status,
      altitude,
      heading,
      satellites
    } = telemetry;

    db.run(
      `INSERT INTO positions (
        device_id, timestamp, latitude, longitude, speed,
        battery_level, ignition_status, engine_status,
        gsm_signal, gps_signal, network_status,
        altitude, heading, satellites
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        deviceId, timestamp, latitude, longitude, speed,
        battery_level, ignition_status, engine_status,
        gsm_signal, gps_signal, network_status,
        altitude, heading, satellites
      ],
      function(err) {
        if (err) {
          reject(err);
        } else {
          // Update device status to online
          updateDeviceStatus(deviceId, 'online')
            .then(() => resolve(this.lastID))
            .catch(reject);
        }
      }
    );
  });
};

const getLastPosition = (deviceId) => {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM positions WHERE device_id = ? ORDER BY timestamp DESC LIMIT 1',
      [deviceId],
      (err, row) => {
        if (err) reject(err);
        else resolve(row);
      }
    );
  });
};

const getPositionHistory = (deviceId, limit = 100) => {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM positions WHERE device_id = ? ORDER BY timestamp DESC LIMIT ?',
      [deviceId, limit],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      }
    );
  });
};

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  verifyPassword,
  createDevice,
  findDeviceBySerial,
  findDeviceById,
  getDevicesByUser,
  updateDeviceStatus,
  deleteDevice,
  insertPosition,
  getLastPosition,
  getPositionHistory
};
