import { useState } from 'react';
import { useTranslation } from 'react-i18next';
// Common international dialing codes (extendable)
const COUNTRY_CODES = [
  { code: '+213', label: 'DZ +213' },
  { code: '+212', label: 'MA +212' },
  { code: '+216', label: 'TN +216' },
  { code: '+20', label: 'EG +20' },
  { code: '+971', label: 'AE +971' },
  { code: '+966', label: 'SA +966' },
  { code: '+962', label: 'JO +962' },
  { code: '+961', label: 'LB +961' },
  { code: '+90', label: 'TR +90' },
  { code: '+1', label: 'US/CA +1' },
  { code: '+44', label: 'UK +44' },
  { code: '+33', label: 'FR +33' },
  { code: '+49', label: 'DE +49' },
  { code: '+39', label: 'IT +39' },
  { code: '+34', label: 'ES +34' },
  { code: '+31', label: 'NL +31' },
  { code: '+46', label: 'SE +46' },
  { code: '+45', label: 'DK +45' },
  { code: '+41', label: 'CH +41' },
  { code: '+48', label: 'PL +48' },
  { code: '+351', label: 'PT +351' },
  { code: '+43', label: 'AT +43' },
  { code: '+86', label: 'CN +86' },
  { code: '+81', label: 'JP +81' },
  { code: '+82', label: 'KR +82' },
  { code: '+91', label: 'IN +91' },
  { code: '+62', label: 'ID +62' },
  { code: '+60', label: 'MY +60' },
  { code: '+63', label: 'PH +63' },
  { code: '+65', label: 'SG +65' },
  { code: '+61', label: 'AU +61' },
  { code: '+55', label: 'BR +55' },
  { code: '+52', label: 'MX +52' },
  { code: '+27', label: 'ZA +27' }
];
import { devicesAPI } from '../services/api';

function Settings() {
  const { t } = useTranslation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [formData, setFormData] = useState({
    serial: '',
    name: '',
    simNumber: ''
  });
  const [countryCode, setCountryCode] = useState('+213');
  const [simLocal, setSimLocal] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [serialError, setSerialError] = useState('');
  const [simError, setSimError] = useState('');

  // Accept either IMEI (15 digits) or uppercase alphanumeric serial (8-20 chars)
  const serialRegex = /^(\d{15}|[A-Z0-9]{8,20})$/;

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSerialChange = (e) => {
    const raw = e.target.value || '';
    // Normalize: remove spaces, make uppercase
    const normalized = raw.replace(/\s+/g, '').toUpperCase();
    setFormData({ ...formData, serial: normalized });
    // Live validation and length feedback
    if (normalized.length === 0) {
      setSerialError('');
    } else if (/^\d+$/.test(normalized) && normalized.length !== 15) {
      setSerialError('IMEI must be exactly 15 digits.');
    } else if (!/^\d+$/.test(normalized) && (normalized.length < 8 || normalized.length > 20)) {
      setSerialError('Serial must be 8–20 uppercase letters/digits.');
    } else if (!serialRegex.test(normalized)) {
      setSerialError('Invalid serial format.');
    } else {
      setSerialError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(null);
    setLoading(true);

    try {
      if (!serialRegex.test(formData.serial)) {
        throw new Error('Invalid serial/IMEI. Use 15-digit IMEI or 8-20 uppercase letters/digits.');
      }

      // Validate SIM: allow 6–14 local digits
      if (simLocal && !/^\d{6,14}$/.test(simLocal)) {
        setSimError('Enter 6 to 14 digits for the local number.');
        throw new Error('Invalid SIM local number');
      }
      const finalSim = simLocal ? `${countryCode}${simLocal}` : '';
      const response = await devicesAPI.create(
        formData.serial,
        formData.name,
        finalSim
      );

      if (response.data.ok) {
        setSuccess(response.data);
        setFormData({ serial: '', name: '', simNumber: '' });
        setSimLocal('');
        setSerialError('');
        setSimError('');
      } else {
        setError(response.data.error || 'Failed to add device');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add device');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">{t('settings.title')}</h1>
        <p className="text-gray-600 mt-2">{t('settings.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* User Profile */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">{t('settings.profile.title')}</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('settings.profile.name')}</label>
              <input
                type="text"
                disabled
                value={user.name || 'N/A'}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('settings.profile.email')}</label>
              <input
                type="email"
                disabled
                value={user.email || 'N/A'}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
              />
            </div>
          </div>

          <p className="text-sm text-gray-500 mt-6">
            {t('settings.profile.comingSoon')}
          </p>
        </div>

        {/* Add Device */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">{t('settings.add.title')}</h2>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm font-semibold text-green-900 mb-2">
                ✓ {t('settings.add.success')}
              </p>
              <div className="bg-white border border-green-300 rounded p-3 mt-3">
                <p className="text-xs font-semibold text-gray-700 mb-1">{t('settings.add.deviceKeyLabel')}</p>
                <code className="text-xs bg-gray-100 px-2 py-1 rounded block break-all font-mono text-red-600">
                  {success.device.deviceKey}
                </code>
              </div>
              <p className="text-xs text-green-700 mt-2">
                {t('settings.add.successHint')}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="serial" className="block text-sm font-medium text-gray-700 mb-1">
                {t('settings.add.serialLabel')} <span className="text-red-500">*</span>
              </label>
              <input
                id="serial"
                name="serial"
                type="text"
                required
                value={formData.serial}
                onChange={handleSerialChange}
                pattern="^(\\d{15}|[A-Z0-9]{8,20})$"
                aria-invalid={!!serialError}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 outline-none transition ${serialError ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500 focus:border-transparent'}`}
                placeholder="e.g., GPS123456789"
              />
              {serialError ? (
                <p className="text-xs text-red-600 mt-1">{serialError}</p>
              ) : (
                <p className="text-xs text-gray-500 mt-1">
                  {t('settings.add.serialHelp')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                {t('settings.add.nameLabel')} <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                placeholder="e.g., My Car, Delivery Truck #1"
              />
              <p className="text-xs text-gray-500 mt-1">
                {t('settings.add.nameHelp')}
              </p>
            </div>

            <div>
              <label htmlFor="simNumber" className="block text-sm font-medium text-gray-700 mb-1">
                {t('settings.add.simLabel')} <span className="text-gray-500 text-xs">({t('common.optional')})</span>
              </label>
              <div className="flex gap-2">
                <select
                  id="countryCode"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="px-3 py-3 border border-gray-300 rounded-lg bg-white"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code + c.label} value={c.code}>{c.label}</option>
                  ))}
                </select>
                <input
                  id="simLocal"
                  name="simLocal"
                  type="tel"
                  inputMode="numeric"
                  value={simLocal}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '');
                    setSimLocal(cleaned);
                    if (cleaned && !/^\d{6,14}$/.test(cleaned)) {
                      setSimError('Enter 6 to 14 digits for the local number.');
                    } else {
                      setSimError('');
                    }
                  }}
                  aria-invalid={!!simError}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 outline-none transition ${simError ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-primary-500 focus:border-transparent'}`}
                  placeholder="1234567890"
                />
              </div>
              {simError ? (
                <p className="text-xs text-red-600 mt-1">{simError}</p>
              ) : (
                <p className="text-xs text-gray-500 mt-1">
                  {t('settings.add.simHelp')}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary-600 text-white py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? t('settings.add.submitting') : t('settings.add.submit')}
            </button>
          </form>
        </div>
      </div>

      {/* TK303G/GT06 Configuration Guide */}
      <div className="mt-8 bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          📡 Coban TK303G / GT06 Protocol Configuration
        </h2>
        
        <div className="space-y-4 text-sm text-gray-700">
          <div className="bg-blue-50 border border-blue-200 rounded p-4">
            <p className="text-blue-900 font-semibold mb-2">
              ⚠️ Important: Coban TK303G uses GT06 protocol (TCP), NOT HTTP POST
            </p>
            <p className="text-blue-800">
              The TK303G communicates via GPRS using the GT06 binary protocol. Configure it to connect to your server's TCP port.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Step 1: Add Device in Yala Tracker</h3>
            <p>Use the form above to register your TK303G. Enter the device's <strong>15-digit IMEI</strong> as the Serial/IMEI.</p>
            <p className="mt-2 text-xs text-gray-600">You can find the IMEI on the device label or by sending SMS command: <code className="bg-gray-100 px-1 rounded">smsadmin123456</code></p>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Step 2: Configure TK303G via SMS</h3>
            <p className="mb-2">Send these SMS commands to the SIM card in your TK303G:</p>
            <div className="bg-gray-50 border border-gray-200 rounded p-4 mt-2 font-mono text-xs space-y-2">
              <div>
                <p className="font-semibold text-gray-900">Set APN (your mobile operator's APN):</p>
                <p className="text-gray-700">smsadmin123456*apn*APN_NAME</p>
                <p className="text-xs text-gray-600 mt-1">Example: <code>smsadmin123456*apn*internet</code></p>
              </div>
              <div>
                <p className="font-semibold text-gray-900">Set Server IP and Port:</p>
                <p className="text-gray-700">smsadmin123456*ip*YOUR_SERVER_IP*5023</p>
                <p className="text-xs text-gray-600 mt-1">Example: <code>smsadmin123456*ip*192.168.1.100*5023</code></p>
                <p className="text-xs text-gray-600 mt-1">⚠️ Use your server's public IP address or domain name</p>
              </div>
              <div>
                <p className="font-semibold text-gray-900">Enable GPRS Mode:</p>
                <p className="text-gray-700">smsadmin123456*gprs*1</p>
              </div>
              <div>
                <p className="font-semibold text-gray-900">Set Reporting Interval (seconds):</p>
                <p className="text-gray-700">smsadmin123456*time*30</p>
                <p className="text-xs text-gray-600 mt-1">30 seconds = reports every 30 seconds (adjust as needed)</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Step 3: Verify Connection</h3>
            <p className="mb-2">After configuration:</p>
            <ul className="list-disc list-inside space-y-1 ml-4 text-gray-700">
              <li>Check backend logs for: <code className="bg-gray-100 px-1 rounded">✓ GT06 device connected: IMEI XXXXX</code></li>
              <li>Device should appear as "online" in the dashboard</li>
              <li>GPS positions should start appearing on the map</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Network Requirements</h3>
            <div className="bg-yellow-50 border border-yellow-200 rounded p-4 mt-2">
              <p className="text-yellow-900 font-semibold mb-2">⚠️ Deployment Checklist:</p>
              <ul className="list-disc list-inside space-y-1 text-yellow-800 text-xs">
                <li>Server must have a <strong>public IP address</strong> or domain name</li>
                <li>Port <strong>5023</strong> must be open in firewall (TCP)</li>
                <li>Router port forwarding: External 5023 → Server IP:5023</li>
                <li>Server must be accessible from the internet (not behind strict NAT)</li>
                <li>GT06 service listens on <code>0.0.0.0:5023</code> (all interfaces)</li>
              </ul>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Common APN Settings</h3>
            <div className="bg-gray-50 border border-gray-200 rounded p-4 mt-2">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><strong>Algeria (Djezzy):</strong> internet</div>
                <div><strong>Algeria (Mobilis):</strong> internet</div>
                <div><strong>Algeria (Ooredoo):</strong> internet</div>
                <div><strong>Morocco (IAM):</strong> internet.iam.ma</div>
                <div><strong>Morocco (INWI):</strong> internet.inwi.ma</div>
                <div><strong>Tunisia (Orange):</strong> internet</div>
                <div><strong>France (Orange):</strong> orange.fr</div>
                <div><strong>France (SFR):</strong> sl2sfr</div>
              </div>
              <p className="text-xs text-gray-600 mt-2">Contact your mobile operator for the correct APN if unsure.</p>
            </div>
          </div>

          <div className="bg-green-50 border border-green-200 rounded p-4">
            <p className="text-green-900">
              <strong>✅ Success Indicators:</strong> When properly configured, you'll see connection logs in the backend console and real-time GPS updates in the web interface.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Settings;

