import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authAPI } from '../services/api';

function Register() {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const response = await authAPI.register(
        formData.email,
        formData.password,
        formData.name
      );
      
      if (response.data.ok) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        navigate('/app/dashboard');
      } else {
        setError(response.data.error || 'Registration failed');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to register. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 animated-background relative">
      {/* Animated Background Elements */}
      <div className="map-grid"></div>
      
      {/* Pulsing Circles */}
      <div className="pulsing-circle pulse-1"></div>
      <div className="pulsing-circle pulse-2"></div>
      <div className="pulsing-circle pulse-3"></div>
      
      {/* Floating GPS Icons */}
      <div className="floating-gps-icon gps-icon-1"></div>
      <div className="floating-gps-icon gps-icon-2"></div>
      <div className="floating-gps-icon gps-icon-3"></div>
      <div className="floating-gps-icon gps-icon-4"></div>
      <div className="floating-gps-icon gps-icon-5"></div>
      
      {/* GPS Signal Waves */}
      <div className="gps-wave gps-wave-1"></div>
      <div className="gps-wave gps-wave-2"></div>
      <div className="gps-wave gps-wave-3"></div>
      
      {/* Animated Satellite */}
      <div className="animated-satellite"></div>
      
      {/* GPS Location Pins */}
      <div className="gps-pin gps-pin-1"></div>
      <div className="gps-pin gps-pin-2"></div>
      <div className="gps-pin gps-pin-3"></div>
      
      {/* Floating Particles */}
      <div className="floating-particle particle-1"></div>
      <div className="floating-particle particle-2"></div>
      <div className="floating-particle particle-3"></div>
      <div className="floating-particle particle-4"></div>
      <div className="floating-particle particle-5"></div>
      
      <div className="max-w-md w-full relative z-10">
        {/* Logo & Title */}
        <div className="text-center mb-8 logo-animate">
          <div className="flex justify-center mb-4">
            <img src="/logo.jpeg" alt="Yala Tracker" className="h-24 w-auto max-w-[200px]" />
          </div>
          <h1 className="text-4xl font-bold text-primary-600 mb-2 tracking-tight">{t('brand.name')}</h1>
          <p className="text-gray-600 text-lg">{t('brand.tagline')}</p>
        </div>

        {/* Register Card with Glassmorphism */}
        <div className="glass-card rounded-3xl p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 tracking-tight">{t('auth.signUpTitle')}</h2>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                {t('auth.fullNameLabel')}
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleChange}
                className="w-full px-4 py-3 premium-input rounded-xl outline-none"
                placeholder={t('auth.fullNamePlaceholder')}
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                {t('auth.emailLabel')}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-3 premium-input rounded-xl outline-none"
                placeholder={t('auth.emailPlaceholder')}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                {t('auth.passwordLabel')}
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={handleChange}
                className="w-full px-4 py-3 premium-input rounded-xl outline-none"
                placeholder={t('auth.passwordPlaceholder')}
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                {t('auth.confirmPasswordLabel')}
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                value={formData.confirmPassword}
                onChange={handleChange}
                className="w-full px-4 py-3 premium-input rounded-xl outline-none"
                placeholder={t('auth.passwordPlaceholder')}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full premium-button text-white py-3.5 rounded-xl font-semibold text-base disabled:opacity-50 disabled:cursor-not-allowed relative z-10"
            >
              {loading ? t('auth.signUpSubmitting') : t('auth.signUpButton')}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              {t('auth.haveAccount')}{' '}
              <Link to="/login" className="text-primary-600 font-medium hover:text-primary-700 transition-colors">
                {t('auth.signInLink')}
              </Link>
            </p>
          </div>
        </div>

        <p className="text-center text-sm text-gray-500 mt-8">
          {t('brand.subtitle')}
        </p>
      </div>
    </div>
  );
}

export default Register;




