import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Mascot from '../components/brand/Mascot';
import { SceneDefs } from '../components/brand/Scene';
import LoginPage from '../features/auth/LoginPage';
import { login, setAuthLostHandler, setToken } from '../lib/api';
import { loadAuth, saveAuth } from '../lib/storage';
import Workspace from './Workspace';

/** Signed out or signed in: checks a saved login, then shows the login screen or the app. */
export default function App() {
  const { t } = useTranslation();
  const [auth, setAuth] = useState(null); // { username, token }
  const [checking, setChecking] = useState(true);

  function logout() {
    setToken(null);
    saveAuth(null);
    setAuth(null);
  }

  useEffect(() => {
    setAuthLostHandler(logout);
    const saved = loadAuth();
    if (!saved?.token) {
      setChecking(false);
      return;
    }
    // Re-check the saved login once, so an old or changed password does not leave a broken session.
    setToken(saved.token);
    login()
      .then((me) => setAuth({ username: me.username, token: saved.token }))
      .catch((e) => {
        if (e.status === 401) {
          setToken(null);
          saveAuth(null);
        } else {
          // Offline, or the server restarting: keep the saved login; screens show their own load errors.
          setAuth(saved);
        }
      })
      .finally(() => setChecking(false));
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
