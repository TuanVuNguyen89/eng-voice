import { createRoot } from 'react-dom/client';
import App from './App';
import { applyTheme } from './theme';
import './styles.css';

// Paint the saved theme before the first render, so a dark-mode user never sees a white flash.
try {
  applyTheme(JSON.parse(localStorage.getItem('speakbot.prefs.v2') || '{}').theme);
} catch (e) {
  applyTheme('system');
}

// No StrictMode: it double-runs effects in development, which would speak the opening line twice.
createRoot(document.getElementById('root')).render(<App />);
