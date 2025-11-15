import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTranslation } from 'react-i18next';
import { devicesAPI, tripsAPI } from '../services/api';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const DEFAULT_CENTER = [36.7538, 3.0588];
const SPEED_OPTIONS = [
  { label: '0.5x', value: 0.5 },
  { label: '1x', value: 1 },
  { label: '2x', value: 2 },
  { label: '4x', value: 4 }
];

const createVehicleIcon = () =>
  L.divIcon({
    className: 'playback-vehicle-marker',
    html: `
      <div style="
        background-color: #2563eb;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 6px rgba(0,0,0,0.2);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
          <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/>
        </svg>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16]
  });

const toDateTimeLocal = (date) => {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

function PlaybackBounds({ positions, focus }) {
  const map = useMap();

  useEffect(() => {
    if (positions.length > 1) {
      const bounds = positions.map((pos) => [pos.latitude, pos.longitude]);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
    } else if (positions.length === 1) {
      map.setView([positions[0].latitude, positions[0].longitude], 15);
    }
  }, [positions, map]);

  useEffect(() => {
    if (focus) {
      map.panTo([focus.latitude, focus.longitude], { animate: true });
    }
  }, [focus, map]);

  return null;
}

function Playback() {
  const { t } = useTranslation();
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [start, setStart] = useState(() => toDateTimeLocal(new Date(Date.now() - 60 * 60 * 1000)));
  const [end, setEnd] = useState(() => toDateTimeLocal(new Date()));
  const [positions, setPositions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  useEffect(() => {
    const loadDevices = async () => {
      try {
        const response = await devicesAPI.getAll();
        if (response.data.ok) {
          const fetchedDevices = response.data.devices;
          setDevices(fetchedDevices);
          setSelectedDeviceId((prev) => {
            if (prev) {
              return prev;
            }
            const first = fetchedDevices[0];
            return first ? String(first.id) : '';
          });
        }
      } catch (err) {
        console.error(err);
        setError(t('common.loadingVehicles'));
      }
    };
    loadDevices();
  }, [t]);

  useEffect(() => {
    if (!isPlaying || positions.length <= 1) {
      return undefined;
    }

    const interval = setInterval(() => {
      setCurrentIndex((prev) => {
        if (prev >= positions.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, Math.max(250, 1000 / playbackSpeed));

    return () => clearInterval(interval);
  }, [isPlaying, playbackSpeed, positions.length]);

  const currentPosition = positions[currentIndex] || null;
  const polylinePositions = useMemo(
    () => positions.map((pos) => [pos.latitude, pos.longitude]),
    [positions]
  );

  const distanceKm = summary?.distanceKm ?? null;
  const stopCount = summary?.stops ?? null;
  const stopDurationMinutes = summary?.stopDurationMinutes ?? null;

  const handleLoadHistory = async (event) => {
    event.preventDefault();
    if (!selectedDeviceId) {
      setError(t('playback.noDevice'));
      return;
    }

    const startDate = new Date(start);
    const endDate = new Date(end);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setError(t('playback.invalidDates'));
      return;
    }
    if (startDate > endDate) {
      setError(t('playback.invalidRange'));
      return;
    }

    setLoading(true);
    setError('');
    setIsPlaying(false);

    const params = {
      start: startDate.toISOString(),
      end: endDate.toISOString()
    };

    try {
      const [positionsResponse, summaryResponse] = await Promise.all([
        tripsAPI.getPositions(selectedDeviceId, params),
        tripsAPI.getSummary(selectedDeviceId, params)
      ]);

      if (!positionsResponse.data.ok) {
        throw new Error(positionsResponse.data.error || 'Failed to load positions');
      }

      const fetchedPositions = positionsResponse.data.positions;
      setPositions(fetchedPositions);
      setCurrentIndex(0);

      if (summaryResponse.data?.ok) {
        setSummary(summaryResponse.data);
      } else {
        setSummary(null);
      }
      if (fetchedPositions.length === 0) {
        setError(t('playback.noPoints'));
      }
    } catch (err) {
      console.error(err);
      setError(err.message || t('playback.noPoints'));
      setPositions([]);
      setSummary(null);
      setCurrentIndex(0);
    } finally {
      setLoading(false);
    }
  };

  const handlePlayPause = () => {
    if (positions.length === 0) {
      return;
    }
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (currentIndex >= positions.length - 1) {
        setCurrentIndex(0);
      }
      setIsPlaying(true);
    }
  };

  const handleSliderChange = (event) => {
    const value = Number(event.target.value);
    setCurrentIndex(value);
    setIsPlaying(false);
  };

  const startPoint = positions[0] || null;
  const endPoint = positions.length > 1 ? positions[positions.length - 1] : null;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">{t('playback.title')}</h1>
        <p className="text-gray-600 mt-2">
          {t('playback.subtitle')}
        </p>
      </div>

      <form
        onSubmit={handleLoadHistory}
        className="bg-white rounded-lg shadow p-6 mb-6 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('playback.deviceLabel')}
            </label>
            <select
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              value={selectedDeviceId}
              onChange={(event) => setSelectedDeviceId(event.target.value)}
            >
              {devices.length === 0 && <option value="">{t('common.noDevices')}</option>}
              {devices.map((device) => (
                <option key={device.id} value={device.id}>
                  {device.name} ({device.serial})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('playback.startLabel')}
            </label>
            <input
              type="datetime-local"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              value={start}
              onChange={(event) => setStart(event.target.value)}
              max={end}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('playback.endLabel')}
            </label>
            <input
              type="datetime-local"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              value={end}
              onChange={(event) => setEnd(event.target.value)}
              min={start}
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              disabled={loading || !selectedDeviceId}
            >
              {loading ? t('common.loadingPlayback') : t('playback.loadHistory')}
            </button>
          </div>
        </div>
        {error && (
          <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-red-700 text-sm">
            {error}
          </div>
        )}
      </form>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-4">
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="h-[540px]">
              <MapContainer
                center={currentPosition ? [currentPosition.latitude, currentPosition.longitude] : DEFAULT_CENTER}
                zoom={13}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <PlaybackBounds positions={positions} focus={currentPosition} />
                {polylinePositions.length > 1 && (
                  <Polyline
                    positions={polylinePositions}
                    pathOptions={{ color: '#2563eb', weight: 4, opacity: 0.8 }}
                  />
                )}
                {startPoint && (
                  <CircleMarker
                    center={[startPoint.latitude, startPoint.longitude]}
                    pathOptions={{ color: '#10b981', fillColor: '#10b981', radius: 8 }}
                  >
                    <Popup>
                      <div>
                        <p className="font-semibold text-sm">Start</p>
                        <p className="text-xs text-gray-600">{new Date(startPoint.timestamp).toLocaleString()}</p>
                      </div>
                    </Popup>
                  </CircleMarker>
                )}
                {endPoint && (
                  <CircleMarker
                    center={[endPoint.latitude, endPoint.longitude]}
                    pathOptions={{ color: '#f97316', fillColor: '#f97316', radius: 8 }}
                  >
                    <Popup>
                      <div>
                        <p className="font-semibold text-sm">End</p>
                        <p className="text-xs text-gray-600">{new Date(endPoint.timestamp).toLocaleString()}</p>
                      </div>
                    </Popup>
                  </CircleMarker>
                )}
                {currentPosition && (
                  <Marker
                    position={[currentPosition.latitude, currentPosition.longitude]}
                    icon={createVehicleIcon()}
                  >
                    <Popup>
                      <div className="space-y-1 text-sm">
                        <p className="font-semibold">Current position</p>
                        <p className="text-gray-600">
                          {new Date(currentPosition.timestamp).toLocaleString()}
                        </p>
                        <p>Speed: {(currentPosition.speed || 0).toFixed(1)} km/h</p>
                        {currentPosition.ignition_status && <p>Ignition: {currentPosition.ignition_status}</p>}
                        {currentPosition.engine_status && <p>Engine: {currentPosition.engine_status}</p>}
                      </div>
                    </Popup>
                  </Marker>
                )}
              </MapContainer>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 mt-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={handlePlayPause}
                  disabled={positions.length === 0}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
                >
                  {isPlaying ? t('playback.pause') : t('playback.play')}
                </button>
                <button
                  onClick={() => {
                    setCurrentIndex(0);
                    setIsPlaying(false);
                  }}
                  disabled={positions.length === 0}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  {t('playback.reset')}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">{t('playback.speed')}</span>
                <div className="flex items-center gap-2">
                  {SPEED_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setPlaybackSpeed(option.value)}
                      className={`px-3 py-1 text-sm rounded-lg border ${
                        playbackSpeed === option.value
                          ? 'bg-primary-600 text-white border-primary-600'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6">
              <input
                type="range"
                min={0}
                max={positions.length ? positions.length - 1 : 0}
                value={currentIndex}
                onChange={handleSliderChange}
                disabled={positions.length === 0}
                className="w-full"
              />
              <div className="flex justify-between text-sm text-gray-500 mt-2">
                <span>
                  {positions.length > 0
                    ? new Date(positions[0].timestamp).toLocaleString()
                    : '--'}
                </span>
                <span>
                  {currentPosition
                    ? new Date(currentPosition.timestamp).toLocaleString()
                    : '--'}
                </span>
                <span>
                  {positions.length > 0
                    ? new Date(positions[positions.length - 1].timestamp).toLocaleString()
                    : '--'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="xl:col-span-1 space-y-4">
          <div className="bg-white rounded-lg shadow p-5">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">{t('playback.summaryTitle')}</h2>
            {positions.length === 0 && !loading ? (
              <p className="text-sm text-gray-500">
                {t('playback.summaryHint')}
              </p>
            ) : null}
            {loading && (
              <p className="text-sm text-gray-500">{t('common.loadingPlayback')}</p>
            )}
            {!loading && positions.length > 0 && (
              <ul className="space-y-3 text-sm text-gray-700">
                <li className="flex items-center justify-between">
                  <span>{t('playback.totalPoints')}</span>
                  <span className="font-semibold">{positions.length}</span>
                </li>
                {distanceKm !== null && (
                  <li className="flex items-center justify-between">
                    <span>{t('playback.distance')}</span>
                    <span className="font-semibold">{distanceKm} km</span>
                  </li>
                )}
                {stopCount !== null && (
                  <li className="flex items-center justify-between">
                    <span>{t('playback.stops')}</span>
                    <span className="font-semibold">{stopCount}</span>
                  </li>
                )}
                {stopDurationMinutes !== null && (
                  <li className="flex items-center justify-between">
                    <span>{t('playback.stoppedTime')}</span>
                    <span className="font-semibold">{stopDurationMinutes} min</span>
                  </li>
                )}
                {startPoint && (
                  <li>
                    <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{t('playback.startPoint')}</p>
                    <p className="font-medium text-gray-900">
                      {new Date(startPoint.timestamp).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500">
                      Lat {startPoint.latitude.toFixed(6)}, Lon {startPoint.longitude.toFixed(6)}
                    </p>
                  </li>
                )}
                {endPoint && (
                  <li>
                    <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{t('playback.endPoint')}</p>
                    <p className="font-medium text-gray-900">
                      {new Date(endPoint.timestamp).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500">
                      Lat {endPoint.latitude.toFixed(6)}, Lon {endPoint.longitude.toFixed(6)}
                    </p>
                  </li>
                )}
              </ul>
            )}
          </div>

          {currentPosition && (
            <div className="bg-white rounded-lg shadow p-5 space-y-2 text-sm text-gray-700">
              <h2 className="text-lg font-semibold text-gray-900">{t('playback.pointDetails')}</h2>
              <p className="text-gray-600">
                {new Date(currentPosition.timestamp).toLocaleString()}
              </p>
              <p>{t('common.speed')}: {t('common.kmh', { value: (currentPosition.speed || 0).toFixed(1) })}</p>
              <p>{t('vehicles.latitude')} {currentPosition.latitude.toFixed(6)}</p>
              <p>{t('vehicles.longitude')} {currentPosition.longitude.toFixed(6)}</p>
              {currentPosition.heading !== null && currentPosition.heading !== undefined && (
                <p>{t('common.heading')}: {currentPosition.heading.toFixed(0)}°</p>
              )}
              {currentPosition.gsm_signal !== null && currentPosition.gsm_signal !== undefined && (
                <p>{t('common.gsm')}: {currentPosition.gsm_signal}%</p>
              )}
              {currentPosition.gps_signal !== null && currentPosition.gps_signal !== undefined && (
                <p>{t('common.gps')}: {currentPosition.gps_signal}%</p>
              )}
              {currentPosition.battery_level !== null && currentPosition.battery_level !== undefined && (
                <p>{t('common.battery')}: {currentPosition.battery_level}%</p>
              )}
              {currentPosition.ignition_status && <p>{t('vehicles.ignition')} {currentPosition.ignition_status}</p>}
              {currentPosition.engine_status && <p>{t('vehicles.engine')} {currentPosition.engine_status}</p>}
              {currentPosition.network_status && <p>{currentPosition.network_status}</p>}
            </div>
          )}

          {positions.length === 0 && !loading && (
            <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-lg p-4 text-sm">
              <p className="font-semibold mb-2">{t('playback.tipsTitle')}</p>
              <ul className="list-disc list-inside space-y-1">
                <li>{t('playback.tipShortRange')}</li>
                <li>{t('playback.tipSpeed')}</li>
                <li>{t('playback.tipSlider')}</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Playback;

