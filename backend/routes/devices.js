const express = require('express');
const { createDevice, getDevicesByUser, findDeviceBySerial, deleteDevice } = require('../models');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// All routes in this file require authentication
router.use(authMiddleware);

// Get all devices for current user
router.get('/', async (req, res) => {
  try {
    const devices = await getDevicesByUser(req.user.id);
    
    res.json({
      ok: true,
      devices: devices.map(device => ({
        id: device.id,
        serial: device.serial,
        name: device.name,
        simNumber: device.sim_number,
        status: device.status,
        createdAt: device.created_at,
        lastUpdate: device.last_update,
        lastPosition: device.last_update ? {
          lat: device.last_lat,
          lon: device.last_lon,
          speed: device.last_speed,
          timestamp: device.last_update,
          battery: device.battery_level,
          ignition: device.ignition_status,
          engine: device.engine_status,
          gsmSignal: device.gsm_signal,
          gpsSignal: device.gps_signal,
          networkStatus: device.network_status,
          altitude: device.altitude,
          heading: device.heading,
          satellites: device.satellites
        } : null
      }))
    });
  } catch (error) {
    console.error('Get devices error:', error);
    res.status(500).json({
      ok: false,
      error: 'Failed to get devices'
    });
  }
});

// Add new device
router.post('/', async (req, res) => {
  try {
    const { serial, name, simNumber } = req.body;

    // Validate input
    if (!serial || !name) {
      return res.status(400).json({
        ok: false,
        error: 'Serial and name are required'
      });
    }

    // Check if device already exists
    const existingDevice = await findDeviceBySerial(serial);
    if (existingDevice) {
      return res.status(400).json({
        ok: false,
        error: 'Device with this serial already exists'
      });
    }

    // Create device
    const result = await createDevice(req.user.id, serial, name, simNumber || '');

    res.status(201).json({
      ok: true,
      device: {
        id: result.id,
        serial,
        name,
        simNumber: simNumber || '',
        deviceKey: result.deviceKey
      },
      message: 'Device created successfully. Save the device_key - you will need it to configure your GPS tracker.'
    });
  } catch (error) {
    console.error('Create device error:', error);
    res.status(500).json({
      ok: false,
      error: 'Failed to create device'
    });
  }
});

// Delete device
router.delete('/:id', async (req, res) => {
  try {
    const deviceId = parseInt(req.params.id);

    if (isNaN(deviceId)) {
      return res.status(400).json({
        ok: false,
        error: 'Invalid device ID'
      });
    }

    const deleted = await deleteDevice(deviceId, req.user.id);

    if (!deleted) {
      return res.status(404).json({
        ok: false,
        error: 'Device not found or you do not have permission to delete it'
      });
    }

    res.json({
      ok: true,
      message: 'Device deleted successfully'
    });
  } catch (error) {
    console.error('Delete device error:', error);
    res.status(500).json({
      ok: false,
      error: 'Failed to delete device'
    });
  }
});

module.exports = router;
