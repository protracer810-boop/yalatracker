import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { devicesAPI } from '../services/api';
import { onGPSUpdate, offGPSUpdate } from '../services/socket';

function Vehicles() {
  const { t } = useTranslation();
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState(null);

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

  const handleDelete = async (id) => {
    if (!confirm(t('vehicles.deleteConfirm'))) {
      return;
    }

    setDeleteId(id);
    try {
      const response = await devicesAPI.delete(id);
      if (response.data.ok) {
        setDevices(devices.filter(d => d.id !== id));
      } else {
        alert('Failed to delete device: ' + response.data.error);
      }
    } catch (err) {
      alert('Failed to delete device');
      console.error(err);
    } finally {
      setDeleteId(null);
    }
  };

  useEffect(() => {
    fetchDevices();

    // Listen for real-time updates
    const handleGPSUpdate = (data) => {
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
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">{t('common.loadingVehicles')}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('vehicles.title')}</h1>
          <p className="text-gray-600 mt-2">{t('vehicles.subtitle')}</p>
        </div>
        <a
          href="/settings"
          className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
        >
          {t('vehicles.addDeviceButton')}
        </a>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {devices.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">{t('vehicles.emptyTitle')}</h3>
          <p className="text-gray-600 mb-6">{t('vehicles.emptyDescription')}</p>
          <a
            href="/settings"
            className="inline-block px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            {t('common.addFirstDevice')}
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {devices.map((device) => (
            <div key={device.id} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow">
              <div className="p-6">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 mb-1">{device.name}</h3>
                    <span
                      className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${
                        device.status === 'online'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {device.status === 'online' ? t('common.statusOnline') : t('common.statusOffline')}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDelete(device.id)}
                    disabled={deleteId === device.id}
                    className="text-red-600 hover:text-red-800 transition-colors disabled:opacity-50"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>

                {/* Device Info */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm">
                    <span className="text-gray-600 w-24">{t('common.deviceSerial')}</span>
                    <span className="font-mono text-gray-900">{device.serial}</span>
                  </div>
                  {device.simNumber && (
                    <div className="flex items-center text-sm">
                      <span className="text-gray-600 w-20">SIM:</span>
                      <span className="font-mono text-gray-900">{device.simNumber}</span>
                    </div>
                  )}
                </div>

                {/* Telemetry & Location Data */}
                {device.lastPosition ? (
                  <div className="border-t border-gray-200 pt-4 space-y-3">
                    {/* Primary Stats */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">{t('common.speed')}:</span>
                        <span className="font-semibold text-gray-900">
                          {t('common.kmh', { value: device.lastPosition.speed.toFixed(1) })}
                        </span>
                      </div>
                      {device.lastPosition.battery !== undefined && device.lastPosition.battery !== null && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">{t('vehicles.battery')}</span>
                          <span className={`font-semibold ${
                            device.lastPosition.battery > 20 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {device.lastPosition.battery}%
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Status Indicators */}
                    {(device.lastPosition.ignition || device.lastPosition.engine) && (
                      <div className="flex gap-2 flex-wrap">
                        {device.lastPosition.ignition && (
                          <span className={`px-2 py-1 text-xs rounded ${
                            device.lastPosition.ignition === 'ON' 
                              ? 'bg-green-100 text-green-700 border border-green-300' 
                              : 'bg-gray-100 text-gray-700 border border-gray-300'
                          }`}>
                            {t('vehicles.ignition')} {device.lastPosition.ignition}
                          </span>
                        )}
                        {device.lastPosition.engine && (
                          <span className={`px-2 py-1 text-xs rounded ${
                            device.lastPosition.engine === 'ON' 
                              ? 'bg-blue-100 text-blue-700 border border-blue-300' 
                              : 'bg-gray-100 text-gray-700 border border-gray-300'
                          }`}>
                            {t('vehicles.engine')} {device.lastPosition.engine}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Signal & Network */}
                    {(device.lastPosition.gsmSignal !== undefined || device.lastPosition.gpsSignal !== undefined) && (
                      <div className="grid grid-cols-2 gap-2 text-xs">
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
                      </div>
                    )}

                    {/* Location Coordinates */}
                    <div className="bg-gray-50 p-2 rounded text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">{t('vehicles.latitude')}</span>
                        <span className="font-mono text-gray-900">
                          {device.lastPosition.lat.toFixed(6)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-gray-600">{t('vehicles.longitude')}</span>
                        <span className="font-mono text-gray-900">
                          {device.lastPosition.lon.toFixed(6)}
                        </span>
                      </div>
                    </div>

                    {/* Last Update */}
                    <div className="flex items-center justify-between text-xs text-gray-500 border-t pt-2">
                      <span>📅 {t('vehicles.lastUpdate')}</span>
                      <span>{new Date(device.lastUpdate).toLocaleString()}</span>
                    </div>
                  </div>
                ) : (
                  <div className="border-t border-gray-200 pt-4">
                    <p className="text-sm text-gray-500 text-center">{t('vehicles.noLocation')}</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
                <a
                  href={`/map`}
                  className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  View on Map →
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Info Section */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-2">{t('vehicles.statusGuide')}</h3>
        <div className="space-y-1 text-sm text-blue-800">
          <p>{t('vehicles.statusOnline')}</p>
          <p>{t('vehicles.statusOffline')}</p>
          <p>{t('vehicles.statusMoving')}</p>
        </div>
      </div>
    </div>
  );
}

export default Vehicles;

