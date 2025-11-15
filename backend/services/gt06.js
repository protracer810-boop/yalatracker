const net = require('net');
const models = require('../models');

// Minimal GT06/TK303G decoder for login (0x01/0x10) and GPS (0x12) packets
// Supports packets starting with 0x78 0x78 framing.

function toHex(buffer) {
  return buffer.toString('hex');
}

function bcdToImei(buf) {
  // IMEI is BCD coded 8 bytes; typically first nibble is 0x0
  let imei = '';
  for (let i = 0; i < buf.length; i++) {
    const hi = (buf[i] >> 4) & 0x0f;
    const lo = buf[i] & 0x0f;
    imei += hi.toString(10);
    imei += lo.toString(10);
  }
  // Remove any leading zeros beyond 15 digits
  imei = imei.replace(/^0+/, '');
  return imei.slice(0, 15);
}

function parseCoordinate(raw) {
  // GT06 stores coordinate as 4-byte integer: value / (30000 * 60)
  const int = raw.readUInt32BE(0);
  return int / 30000 / 60;
}

function decodeGpsPacket(buf) {
  // Example frame: 78 78 len 12 data ... 0D 0A
  // Protocol 0x12 = GPS data
  const protocol = buf[3];
  if (protocol !== 0x12) return null;
  // Date/time: YYMMDDHHMMSS at positions 4..9
  const year = 2000 + buf[4];
  const month = buf[5] - 1;
  const day = buf[6];
  const hour = buf[7];
  const minute = buf[8];
  const second = buf[9];
  const ts = new Date(Date.UTC(year, month, day, hour, minute, second)).toISOString();

  // Satellites, latitude, longitude
  // 10: satellites, 11-14: latitude, 15-18: longitude
  const satellites = buf[10] & 0x0f;
  const lat = parseCoordinate(buf.slice(11, 15));
  const lon = parseCoordinate(buf.slice(15, 19));

  // Speed byte at position 19
  const speed = buf[19];
  // Course/status at 20-21
  const courseStatus = buf.readUInt16BE(20);
  const isWest = (courseStatus & 0x0400) !== 0;
  const isSouth = (courseStatus & 0x0800) !== 0;
  const heading = courseStatus & 0x03ff;

  return {
    ts,
    latitude: isSouth ? -lat : lat,
    longitude: isWest ? -lon : lon,
    speed,
    heading,
    satellites
  };
}

function buildAck(protocol, serial) {
  // 78 78 05 protocol 01 serial(2) checksum(2) 0D 0A
  const resp = Buffer.alloc(10);
  resp[0] = 0x78; resp[1] = 0x78; resp[2] = 0x05; resp[3] = protocol; resp[4] = 0x01;
  resp[5] = (serial >> 8) & 0xff; resp[6] = serial & 0xff;
  // simple checksum: XOR from length to serial (GT06 uses CRC16 but many units accept zero)
  resp[7] = 0x00; resp[8] = 0x00;
  resp[9] = 0x0d; // We'll append 0x0a later if needed but most clients accept 0x0d0a implicitly
  return Buffer.from([0x78,0x78,0x05,protocol,0x01,(serial>>8)&0xff,serial&0xff,0x00,0x00,0x0d,0x0a]);
}

function createGt06Server(io, options = {}) {
  const port = options.port || Number(process.env.GT06_PORT || 5023);
  const server = net.createServer();
  const socketToImei = new Map();

  server.on('connection', (socket) => {
    socket.setKeepAlive(true);
    socket.on('data', async (data) => {
      try {
        // frames may be concatenated; process minimally by searching for 0x78 0x78 and ending 0x0d 0x0a
        let buf = data;
        while (buf && buf.length >= 5) {
          const start = buf.indexOf(Buffer.from([0x78, 0x78]));
          if (start === -1) break;
          if (start > 0) buf = buf.slice(start);
          const len = buf[2];
          const frameLen = 2 + 1 + len + 2; // start + len + payload + tail(0d0a)
          if (buf.length < frameLen) break; // wait for more
          const frame = buf.slice(0, frameLen);
          buf = buf.slice(frameLen);

          const protocol = frame[3];
          const serial = frame.readUInt16BE(frame.length - 4); // before 0d0a

          if (protocol === 0x01 || protocol === 0x10) {
            // Login packet: IMEI after protocol, 8 bytes BCD
            const imeiBcd = frame.slice(4, 12);
            const imei = bcdToImei(imeiBcd);
            socketToImei.set(socket, imei);
            console.log(`✓ GT06 device connected: IMEI ${imei}`);
            socket.write(buildAck(protocol, serial));
          } else if (protocol === 0x12) {
            // GPS data packet
            const gps = decodeGpsPacket(frame);
            const imei = socketToImei.get(socket);
            if (!gps || !imei) continue;

            const device = await models.findDeviceBySerial(imei);
            if (!device) continue;

            // Persist
            await models.insertPosition(device.id, gps.ts, gps.latitude, gps.longitude, gps.speed, {
              heading: gps.heading,
              satellites: gps.satellites
            });

            // Notify frontend (use same event name as HTTP POST endpoint)
            const room = `user:${device.user_id}`;
            io.to(room).emit('gps_update', {
              deviceId: device.id,
              serial: device.serial,
              name: device.name,
              timestamp: gps.ts,
              lat: gps.latitude,
              lon: gps.longitude,
              speed: gps.speed,
              heading: gps.heading,
              satellites: gps.satellites
            });

            socket.write(buildAck(protocol, serial));
          } else if (protocol === 0x13) {
            // Heartbeat packet - just acknowledge
            socket.write(buildAck(protocol, serial));
          } else if (protocol === 0x16) {
            // Alarm packet - acknowledge and log
            console.log(`⚠ GT06 alarm from IMEI ${socketToImei.get(socket) || 'unknown'}`);
            socket.write(buildAck(protocol, serial));
          } else {
            // For other protocols, send generic ack
            console.log(`ℹ GT06 protocol ${protocol.toString(16)} from IMEI ${socketToImei.get(socket) || 'unknown'}`);
            socket.write(buildAck(protocol, serial));
          }
        }
      } catch (err) {
        console.error('GT06 parse error:', err);
      }
    });

    socket.on('error', (e) => {
      console.error('GT06 socket error:', e.message);
    });

    socket.on('close', () => {
      const imei = socketToImei.get(socket);
      if (imei) {
        console.log(`✗ GT06 device disconnected: IMEI ${imei}`);
        socketToImei.delete(socket);
      }
    });
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`✓ GT06 TCP listener started on port ${port}`);
    console.log(`  → Accepting connections from GT06/TK303G devices`);
    console.log(`  → Configure your tracker: Server IP:PORT = your-server-ip:${port}`);
  });

  return server;
}

module.exports = { createGt06Server };




