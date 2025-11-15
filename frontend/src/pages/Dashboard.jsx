import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { devicesAPI } from '../services/api';
import { onGPSUpdate, offGPSUpdate } from '../services/socket';

function Dashboard() {
  const { t } = useTranslation();
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    online: 0,
    offline: 0,
    moving: 0
  });

  const fetchDevices = async () => {
    try {
      const response = await devicesAPI.getAll();
      if (response.data.ok) {
        setDevices(response.data.devices);
        calculateStats(response.data.devices);
      }
    } catch (err) {
      console.error('Failed to load devices:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (deviceList) => {
    const total = deviceList.length;
    const online = deviceList.filter(d => d.status === 'online').length;
    const offline = total - online;
    const moving = deviceList.filter(d => d.lastPosition && d.lastPosition.speed > 5).length;

    setStats({ total, online, offline, moving });
  };

  useEffect(() => {
    fetchDevices();

    // Listen for real-time updates
    const handleGPSUpdate = (data) => {
      setDevices((prevDevices) => {
        const updated = prevDevices.map((device) =>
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
        );
        calculateStats(updated);
        return updated;
      });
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
          <p className="mt-4 text-gray-600">{t('common.loadingDashboard')}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">{t('dashboard.title')}</h1>
        <p className="text-gray-600 mt-2">{t('dashboard.welcome')}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">{t('dashboard.stats.total')}</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.total}</p>
            </div>
            <div className="bg-primary-100 rounded-full p-3">
              <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">{t('dashboard.stats.online')}</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{stats.online}</p>
            </div>
            <div className="bg-green-100 rounded-full p-3">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">{t('dashboard.stats.offline')}</p>
              <p className="text-3xl font-bold text-gray-600 mt-2">{stats.offline}</p>
            </div>
            <div className="bg-gray-100 rounded-full p-3">
              <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">{t('dashboard.stats.moving')}</p>
              <p className="text-3xl font-bold text-blue-600 mt-2">{stats.moving}</p>
            </div>
            <div className="bg-blue-100 rounded-full p-3">
              <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <Link
          to="/app/map"
          className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg shadow-lg p-6 text-white hover:shadow-xl transition-shadow"
        >
          <h3 className="text-xl font-bold mb-2">{t('dashboard.actions.mapTitle')}</h3>
          <p className="text-primary-100">{t('dashboard.actions.mapDescription')}</p>
        </Link>

        <Link
          to="/app/vehicles"
          className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white hover:shadow-xl transition-shadow"
        >
          <h3 className="text-xl font-bold mb-2">{t('dashboard.actions.vehiclesTitle')}</h3>
          <p className="text-green-100">{t('dashboard.actions.vehiclesDescription')}</p>
        </Link>

        <Link
          to="/app/settings"
          className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg p-6 text-white hover:shadow-xl transition-shadow"
        >
          <h3 className="text-xl font-bold mb-2">{t('dashboard.actions.addTitle')}</h3>
          <p className="text-purple-100">{t('dashboard.actions.addDescription')}</p>
        </Link>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">{t('dashboard.recent.title')}</h2>
        </div>
        <div className="p-6">
          {devices.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600 mb-4">{t('dashboard.recent.none')}</p>
              <Link
                to="/app/settings"
                className="inline-block px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                {t('common.addFirstDevice')}
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {devices.slice(0, 5).map((device) => (
                <div key={device.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                  <div className="flex items-center space-x-4">
                    <div className={`w-3 h-3 rounded-full ${device.status === 'online' ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                    <div>
                      <p className="font-medium text-gray-900">{device.name}</p>
                      <p className="text-sm text-gray-600">{t('common.deviceSerial')} {device.serial}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    {device.lastPosition && (
                      <>
                        <p className="text-sm font-medium text-gray-900">
                          {t('common.kmh', { value: device.lastPosition.speed.toFixed(1) })}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(device.lastUpdate).toLocaleTimeString()}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;

