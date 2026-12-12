// Global styles first: each screen's own stylesheet, imported by its component, comes after them
// and can override them.
import './styles/tokens.css';
import './styles/base.css';
import './styles/motion.css';
import './components/ui/ui.css';
import './components/layout/layout.css';
import './components/learning/learning.css';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { initI18n } from './i18n';
import { startErrorReports } from './lib/errorReports';
import { loadPrefs } from './lib/storage';
import { applyTheme } from './lib/theme';

// Paint the saved theme and pick the language before the first render, so nothing flashes.
const prefs = loadPrefs();
applyTheme(prefs.theme);
initI18n(prefs.uiLang);
startErrorReports();

// No StrictMode: it double-runs effects in development, which would speak the opening line twice.
createRoot(document.getElementById('root')).render(<App />);
