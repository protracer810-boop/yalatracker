import { useTranslation } from 'react-i18next';

function LanguageSwitcher({ className = '', darkMode = false }) {
  const { i18n, t } = useTranslation();

  const handleChange = (event) => {
    const newLanguage = event.target.value;
    if (newLanguage !== i18n.language) {
      i18n.changeLanguage(newLanguage);
      localStorage.setItem('tracerpro_language', newLanguage);
    }
  };

  const textColor = darkMode ? 'text-slate-300' : 'text-gray-700';
  const selectStyle = darkMode 
    ? 'border border-slate-600 rounded-lg px-2 py-1 bg-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-primary-500 hover:border-slate-500 transition-colors'
    : 'border border-gray-300 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500';

  return (
    <label className={`flex items-center gap-2 text-sm ${textColor} ${className}`}>
      <span className="font-medium">{t('language.label')}:</span>
      <select
        value={i18n.language}
        onChange={handleChange}
        className={selectStyle}
      >
        <option value="en">{t('language.english')}</option>
        <option value="fr">{t('language.french')}</option>
        <option value="ar">{t('language.arabic')}</option>
      </select>
    </label>
  );
}

export default LanguageSwitcher;


