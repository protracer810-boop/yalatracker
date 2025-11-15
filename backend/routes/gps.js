const express = require('express');
const { findDeviceBySerial, insertPosition } = require('../models');

const router = express.Router();

// Receive GPS telemetry from tracker device
// POST body: { serial, ts, lat, lon, speed }
// Header: x-device-key: <device_key>
router.post('/update', async (req, res) => {
  try {
    const { 
      serial, ts, lat, lon, speed,
      battery, batteryLevel,
      ignition, ignitionStatus,
      engine, engineStatus,
      gsmSignal, gsm,
      gpsSignal, gps,
      networkStatus, network,
      altitude, alt,
      heading, course,
      satellites, sat
    } = req.body;
    const deviceKey = req.headers['x-device-key'];

    // Validate input
    if (!serial || !ts || lat === undefined || lon === undefined) {
      return res.status(400).json({
        ok: false,
        error: 'Missing required fields: serial, ts, lat, lon are required'
      });
    }

    if (!deviceKey) {
      return res.status(401).json({
        ok: false,
        error: 'Missing x-device-key header'
      });
    }

    // Validate coordinates
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return res.status(400).json({
        ok: false,
        error: 'Invalid coordinates. Latitude must be between -90 and 90, longitude between -180 and 180'
      });
    }

    // Find device
    const device = await findDeviceBySerial(serial);
    if (!device) {
      return res.status(403).json({
        ok: false,
        error: 'Device not found'
      });
    }

    // Verify device key
    if (device.device_key !== deviceKey) {
      return res.status(403).json({
        ok: false,
        error: 'Invalid device key'
      });
    }

    // Prepare telemetry data (support multiple field names for compatibility)
    const telemetry = {
      battery_level: battery || batteryLevel,
      ignition_status: ignition || ignitionStatus,
      engine_status: engine || engineStatus,
      gsm_signal: gsmSignal || gsm,
      gps_signal: gpsSignal || gps,
      network_status: networkStatus || network,
      altitude: altitude || alt,
      heading: heading || course,
      satellites: satellites || sat
    };

    // Insert position with telemetry
    const positionId = await insertPosition(
      device.id,
      ts,
      parseFloat(lat),
      parseFloat(lon),
      speed !== undefined ? parseFloat(speed) : 0,
      telemetry
    );

    // Prepare socket event data
    const updateData = {
      deviceId: device.id,
      serial: device.serial,
      name: device.name,
      timestamp: ts,
      lat: parseFloat(lat),
      lon: parseFloat(lon),
      speed: speed !== undefined ? parseFloat(speed) : 0,
      ...telemetry
    };

    // Emit socket event to device owner
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${device.user_id}`).emit('gps_update', updateData);
    }

    res.json({
      ok: true,
      message: 'Position recorded successfully',
      positionId
    });
  } catch (error) {
    console.error('GPS update error:', error);
    res.status(500).json({
      ok: false,
      error: 'Failed to process GPS update'
    });
  }
});

module.exports = router;
