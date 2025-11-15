import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useTranslation } from 'react-i18next';
import { devicesAPI } from '../services/api';
import { onGPSUpdate, offGPSUpdate } from '../services/socket';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in React-Leaflet
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Custom marker icon for vehicles
const createVehicleIcon = (status) => {
  const color = status === 'online' ? '#10b981' : '#6b7280';
  return L.divIcon({
    className: 'custom-vehicle-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
          <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/>
        </svg>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16]
  });
};

// Component to auto-fit map bounds
function MapBounds({ devices }) {
  const map = useMap();

  useEffect(() => {
    if (devices.length > 0) {
      const validDevices = devices.filter(d => d.lastPosition);
      if (validDevices.length > 0) {
        const bounds = validDevices.map(d => [d.lastPosition.lat, d.lastPosition.lon]);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
      }
    }
  }, [devices, map]);

  return null;
}

function Map() {
  const { t } = useTranslation();
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDevice, setSelectedDevice] = useState(null);

  // Fetch devices
  const fetchDevices = async () => {
    try {
      const response = await devicesAPI.getAll();
      if (response.data.ok) {
        setDevices(response.data.devices);
      }
    } catch (err) {
      setError('Failed to load devices');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();

    // Listen for real-time GPS updates
    const handleGPSUpdate = (data) => {
      console.log('GPS Update received:', data);
      setDevices((prevDevices) =>
        prevDevices.map((device) =>
          device.id === data.deviceId
            ? {
                ...device,
                status: 'online',
                lastUpdate: data.timestamp,
                lastPosition: {
                  lat: data.lat,
                  lon: data.lon,
                  speed: data.speed,
                  timestamp: data.timestamp,
                  battery: data.battery_level,
                  ignition: data.ignition_status,
                  engine: data.engine_status,
                  gsmSignal: data.gsm_signal,
                  gpsSignal: data.gps_signal,
                  networkStatus: data.network_status,
                  altitude: data.altitude,
                  heading: data.heading,
                  satellites: data.satellites
                }
              }
            : device
        )
      );
    };

    onGPSUpdate(handleGPSUpdate);

    return () => {
      offGPSUpdate(handleGPSUpdate);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-8rem)]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">{t('common.loadingMap')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  const devicesWithPosition = devices.filter(d => d.lastPosition);
  const defaultCenter = devicesWithPosition.length > 0
    ? [devicesWithPosition[0].lastPosition.lat, devicesWithPosition[0].lastPosition.lon]
    : [36.7538, 3.0588]; // Default to Algiers

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">{t('map.title')}</h1>
        <p className="text-gray-600 mt-2">
          {t('map.subtitle', { count: devicesWithPosition.length })}
        </p>
      </div>

      {devices.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-600 mb-4">{t('common.noDevices')}</p>
          <a
            href="/settings"
            className="inline-block px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            {t('map.addDeviceCta')}
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Device List */}
          <div className="lg:col-span-1 space-y-3 max-h-[calc(100vh-16rem)] overflow-y-auto">
            {devices.map((device) => (
              <div
                key={device.id}
                onClick={() => setSelectedDevice(device)}
                className={`bg-white rounded-lg shadow p-4 cursor-pointer transition-all hover:shadow-md ${
                  selectedDevice?.id === device.id ? 'ring-2 ring-primary-500' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-gray-900">{device.name}</h3>
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full ${
                      device.status === 'online'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {device.status === 'online' ? t('common.statusOnline') : t('common.statusOffline')}
                  </span>
                </div>
                <p className="text-sm text-gray-600">{t('common.deviceSerial')} {device.serial}</p>
                {device.lastPosition && (
                  <>
                    <div className="flex items-center gap-2 mt-2 text-xs">
                      <span className="text-gray-600">
                        {t('map.vehicleSpeed', { speed: device.lastPosition.speed.toFixed(1) })}
                      </span>
                      {device.lastPosition.battery !== undefined && device.lastPosition.battery !== null && (
                        <span className="text-gray-600">
                          {t('map.vehicleBattery', { battery: device.lastPosition.battery })}
                        </span>
                      )}
                    </div>
                    {device.lastPosition.ignition && (
                      <div className="flex items-center gap-2 mt-1 text-xs">
                        <span className={`px-2 py-0.5 rounded ${
                          device.lastPosition.ignition === 'ON' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {t('map.vehicleIgnition', { state: device.lastPosition.ignition })}
                        </span>
                        {device.lastPosition.engine && (
                          <span className={`px-2 py-0.5 rounded ${
                            device.lastPosition.engine === 'ON' 
                              ? 'bg-blue-100 text-blue-700' 
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {t('map.vehicleEngine', { state: device.lastPosition.engine })}
                          </span>
                        )}
                      </div>
                    )}
                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(device.lastUpdate).toLocaleTimeString()}
                    </p>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Map */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow overflow-hidden" style={{ height: '600px' }}>
              <MapContainer
                center={defaultCenter}
                zoom={13}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                
                <MapBounds devices={devicesWithPosition} />

                {devicesWithPosition.map((device) => (
                  <Marker
                    key={device.id}
                    position={[device.lastPosition.lat, device.lastPosition.lon]}
                    icon={createVehicleIcon(device.status)}
                  >
                    <Popup>
                      <div className="p-2 min-w-[280px]">
                        <h3 className="font-bold text-lg mb-3 border-b pb-2">{device.name}</h3>
                        
                        {/* Basic Info */}
                        <div className="space-y-1 mb-3">
                          <p className="text-sm"><strong>{t('common.deviceSerial')}</strong> {device.serial}</p>
                          <p className="text-sm">
                            <strong>{t('common.speed')}:</strong> {t('common.kmh', { value: device.lastPosition.speed.toFixed(1) })}
                          </p>
                        </div>

                        {/* Telemetry Grid */}
                        <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                          {device.lastPosition.battery !== undefined && device.lastPosition.battery !== null && (
                            <div className="bg-gray-50 p-2 rounded">
                              <span className="text-gray-600">{t('vehicles.battery')}</span>
                              <div className="font-semibold">{device.lastPosition.battery}%</div>
                            </div>
                          )}
                          {device.lastPosition.ignition && (
                            <div className="bg-gray-50 p-2 rounded">
                              <span className="text-gray-600">{t('vehicles.ignition')}</span>
                              <div className="font-semibold">{device.lastPosition.ignition}</div>
                            </div>
                          )}
                          {device.lastPosition.engine && (
                            <div className="bg-gray-50 p-2 rounded">
                              <span className="text-gray-600">{t('vehicles.engine')}</span>
                              <div className="font-semibold">{device.lastPosition.engine}</div>
                            </div>
                          )}
                          {device.lastPosition.gsmSignal !== undefined && device.lastPosition.gsmSignal !== null && (
                            <div className="bg-gray-50 p-2 rounded">
                              <span className="text-gray-600">{t('vehicles.gsm')}</span>
                              <div className="font-semibold">{device.lastPosition.gsmSignal}%</div>
                            </div>
                          )}
                          {device.lastPosition.gpsSignal !== undefined && device.lastPosition.gpsSignal !== null && (
                            <div className="bg-gray-50 p-2 rounded">
                              <span className="text-gray-600">{t('vehicles.gps')}</span>
                              <div className="font-semibold">{device.lastPosition.gpsSignal}%</div>
                            </div>
                          )}
                          {device.lastPosition.satellites !== undefined && device.lastPosition.satellites !== null && (
                            <div className="bg-gray-50 p-2 rounded">
                              <span className="text-gray-600">{t('vehicles.satellites')}</span>
                              <div className="font-semibold">{device.lastPosition.satellites}</div>
                            </div>
                          )}
                          {device.lastPosition.altitude !== undefined && device.lastPosition.altitude !== null && (
                            <div className="bg-gray-50 p-2 rounded">
                              <span className="text-gray-600">{t('vehicles.altitude')}</span>
                              <div className="font-semibold">{device.lastPosition.altitude.toFixed(0)}m</div>
                            </div>
                          )}
                          {device.lastPosition.heading !== undefined && device.lastPosition.heading !== null && (
                            <div className="bg-gray-50 p-2 rounded">
                              <span className="text-gray-600">{t('common.heading')}:</span>
                              <div className="font-semibold">{device.lastPosition.heading.toFixed(0)}°</div>
                            </div>
                          )}
                        </div>

                        {/* Location */}
                        <div className="border-t pt-2">
                          <p className="text-xs text-gray-600"><strong>{t('common.location')}:</strong></p>
                          <p className="text-xs text-gray-600">
                            {t('common.coordinates', {
                              lat: device.lastPosition.lat.toFixed(6),
                              lon: device.lastPosition.lon.toFixed(6)
                            })}
                          </p>
                        </div>

                        {/* Timestamp */}
                        <p className="text-xs text-gray-500 mt-2 border-t pt-2">
                          📅 {new Date(device.lastUpdate).toLocaleString()}
                        </p>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Map;

