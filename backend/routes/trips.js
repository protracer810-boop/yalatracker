const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const db = require('../db');
const { findDeviceById } = require('../models');

const DEFAULT_RANGE_MS = 24 * 60 * 60 * 1000; // 24h

// Helper to parse and validate date range
function parseRange(req) {
  const { start, end } = req.query;
  const now = new Date();
  const startDate = start ? new Date(start) : new Date(now.getTime() - DEFAULT_RANGE_MS);
  const endDate = end ? new Date(end) : now;

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    const error = new Error('Invalid date format. Use ISO strings or YYYY-MM-DDTHH:mm');
    error.statusCode = 400;
    throw error;
  }

  if (startDate > endDate) {
    const error = new Error('Start date must be before end date');
    error.statusCode = 400;
    throw error;
  }

  return {
    startIso: startDate.toISOString(),
    endIso: endDate.toISOString()
  };
}

// Ensure device belongs to authenticated user
async function ensureDeviceAccess(deviceId, userId) {
  const device = await findDeviceById(deviceId);
  if (!device || device.user_id !== userId) {
    const error = new Error('Device not found');
    error.statusCode = 404;
    throw error;
  }
  return device;
}

function dbAll(query, params = []) {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows || []);
      }
    });
  });
}

// Get raw positions for a device (date range)
router.get('/:deviceId/positions', auth, async (req, res) => {
  try {
    const deviceId = parseInt(req.params.deviceId, 10);
    if (Number.isNaN(deviceId)) {
      return res.status(400).json({ ok: false, error: 'Invalid device ID' });
    }

    await ensureDeviceAccess(deviceId, req.user.id);
    const { startIso, endIso } = parseRange(req);

    const positions = await dbAll(
      `SELECT 
        id,
        timestamp, 
        latitude, 
        longitude, 
        speed, 
        battery_level, 
        ignition_status, 
        engine_status, 
        gsm_signal, 
        gps_signal,
        network_status,
        altitude,
        heading,
        satellites
      FROM positions 
      WHERE device_id = ? AND timestamp BETWEEN ? AND ? 
      ORDER BY timestamp ASC`,
      [deviceId, startIso, endIso]
    );

    res.json({ ok: true, positions });
  } catch (err) {
    console.error('Trip positions error:', err);
    const status = err.statusCode || 500;
    res.status(status).json({ ok: false, error: err.message || 'Failed to fetch positions' });
  }
});

// Simple daily summary (distance and stops)
router.get('/:deviceId/summary', auth, async (req, res) => {
  try {
    const deviceId = parseInt(req.params.deviceId, 10);
    if (Number.isNaN(deviceId)) {
      return res.status(400).json({ ok: false, error: 'Invalid device ID' });
    }

    await ensureDeviceAccess(deviceId, req.user.id);
    const { startIso, endIso } = parseRange(req);

    const rows = await dbAll(
      'SELECT timestamp, latitude, longitude, speed FROM positions WHERE device_id = ? AND timestamp BETWEEN ? AND ? ORDER BY timestamp ASC',
      [deviceId, startIso, endIso]
    );

    let distanceKm = 0;
    let stops = 0;
    let stopDurationMs = 0;
    let last = null;
    let stopStart = null;

    function haversine(a, b) {
      const R = 6371;
      const dLat = (b.latitude - a.latitude) * Math.PI/180;
      const dLon = (b.longitude - a.longitude) * Math.PI/180;
      const lat1 = a.latitude * Math.PI/180;
      const lat2 = b.latitude * Math.PI/180;
      const s = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;
      return 2*R*Math.asin(Math.sqrt(s));
    }

    for (const p of rows) {
      if (last) {
        distanceKm += haversine(last, p);
        const moving = (p.speed || 0) > 3;
        if (!moving && !stopStart) stopStart = new Date(p.timestamp);
        if (moving && stopStart) {
          stops += 1;
          stopDurationMs += new Date(p.timestamp) - stopStart;
          stopStart = null;
        }
      }
      last = p;
    }
    if (stopStart && last) {
      stopDurationMs += new Date(last.timestamp) - stopStart;
    }

    res.json({ ok: true, distanceKm: Number(distanceKm.toFixed(2)), stops, stopDurationMinutes: Math.round(stopDurationMs/60000) });
  } catch (err) {
    console.error('Trip summary error:', err);
    const status = err.statusCode || 500;
    res.status(status).json({ ok: false, error: err.message || 'Failed to fetch summary' });
  }
});

module.exports = router;