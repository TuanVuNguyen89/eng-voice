import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Mascot from '../components/brand/Mascot';
import { SceneDefs } from '../components/brand/Scene';
import LoginPage from '../features/auth/LoginPage';
import {
  isSessionToken,
  logout as endSession,
  me,
  setAuthLostHandler,
  setToken,
  upgradeSession,
} from '../lib/api';
import { deviceLabel } from '../lib/device';
import { authRemembered, loadAuth, saveAuth } from '../lib/storage';
import Workspace from './Workspace';

/** Signed out or signed in: checks a saved login, then shows the login screen or the app. */
export default function App() {
  const { t } = useTranslation();
  const [auth, setAuth] = useState(null); // { username, token }
  const [checking, setChecking] = useState(true);

  // The server refused the token (expired, signed out elsewhere, new password): forget it.
  function forget() {
    setToken(null);
    saveAuth(null);
    setAuth(null);
    // The next person to sign in starts on the home page, not on the last one's screen.
    window.history.replaceState(null, '', '/');
    document.title = 'Speak English with Sao';
  }

  // Log out: end this device's session on the server too, so the token stops working.
  function logout() {
    endSession().catch(() => {}); // offline: the token still expires on its own
    forget();
  }

  useEffect(() => {
    setAuthLostHandler(forget);
    const saved = loadAuth();
    if (!saved?.token) {
      setChecking(false);
      return;
    }
    let current = saved;
    setToken(saved.token);
    (async () => {
      try {
        if (!isSessionToken(saved.token)) {
          // A login saved before session tokens holds the password itself: swap it for a token.
          const s = await upgradeSession(deviceLabel());
          current = { username: s.username, token: s.token };
          setToken(s.token);
          saveAuth(current, authRemembered());
        }
        // Re-check the saved login once, so an expired or ended session does not linger.
        const who = await me();
        setAuth({ username: who.username, token: current.token });
      } catch (e) {
        if (e.status === 401) {
          setToken(null);
          saveAuth(null);
        } else {
          // Offline, or the server restarting: keep the saved login; screens show their own load errors.
          setAuth(current);
        }
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  let body;
  if (checking) {
    body = (
      <main className="boot" role="status">
        <Mascot mood="thinking" size={72} decorative />
        <p className="muted">{t('auth.checking')}</p>
      </main>
    );
  } else if (!auth) {
    body = (
      <LoginPage
        onAuthed={(a, remember) => {
          saveAuth(a, remember);
          setAuth(a);
        }}
      />
    );
  } else {
    body = <Workspace key={auth.username} username={auth.username} onLogout={logout} />;
  }

  return (
    <>
      <SceneDefs />
      {body}
    </>
  );
}
