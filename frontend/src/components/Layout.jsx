import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher';
import { disconnectSocket } from '../services/socket';

function Layout() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    disconnectSocket();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `px-4 py-2 rounded-lg transition-colors ${
      isActive
        ? 'bg-primary-600 text-white'
        : 'text-gray-700 hover:bg-gray-100'
    }`;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0 flex items-center gap-3">
                <img src="/logo.jpeg" alt="Yala Tracker" className="h-12 w-auto" />
                <h1 className="text-2xl font-bold text-primary-600">{t('brand.name')}</h1>
              </div>
              <LanguageSwitcher className="hidden md:flex" />
            </div>

            {/* Navigation */}
            <nav className="hidden md:flex space-x-2 rtl:space-x-reverse">
              <NavLink to="/app/dashboard" className={navLinkClass}>
                {t('nav.dashboard')}
              </NavLink>
              <NavLink to="/app/map" className={navLinkClass}>
                {t('nav.map')}
              </NavLink>
              <NavLink to="/app/playback" className={navLinkClass}>
                {t('nav.playback')}
              </NavLink>
              <NavLink to="/app/vehicles" className={navLinkClass}>
                {t('nav.vehicles')}
              </NavLink>
              <NavLink to="/app/settings" className={navLinkClass}>
                {t('nav.settings')}
              </NavLink>
            </nav>

            {/* User menu */}
            <div className="flex items-center gap-4 rtl:space-x-reverse">
              <LanguageSwitcher className="md:hidden" />
              <span className="text-sm text-gray-700">{user.email}</span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
              >
                {t('nav.logout')}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation */}
      <nav className="md:hidden bg-white border-b border-gray-200">
        <div className="flex justify-around py-2">
          <NavLink to="/app/dashboard" className={navLinkClass}>
            {t('nav.dashboard')}
          </NavLink>
          <NavLink to="/app/map" className={navLinkClass}>
            {t('nav.map')}
          </NavLink>
          <NavLink to="/app/playback" className={navLinkClass}>
            {t('nav.playback')}
          </NavLink>
          <NavLink to="/app/vehicles" className={navLinkClass}>
            {t('nav.vehicles')}
          </NavLink>
          <NavLink to="/app/settings" className={navLinkClass}>
            {t('nav.settings')}
          </NavLink>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;




