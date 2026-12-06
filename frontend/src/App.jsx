import { useEffect, useState } from 'react';
import { login, setAuthLostHandler, setToken } from './api';
import AuthView from './components/AuthView';
import Mascot from './components/Mascot';
import Workspace from './components/Workspace';
import { loadAuth, saveAuth } from './storage';

// The signed-out / signed-in switch: checks a saved login, then shows the login screen or the app.

export default function App() {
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
    if (!saved || !saved.token) {
      setChecking(false);
      return;
    }
    // Re-check the saved login once, so an old or changed password does not leave a broken session.
    setToken(saved.token);
    login()
      .then((me) => setAuth({ username: me.username, token: saved.token }))
      .catch(() => {
        setToken(null);
        saveAuth(null);
      })
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <main className="auth">
        <div className="auth-loading" role="status">
          <Mascot mood="thinking" size={96} />
          <p className="muted">Checking sign-in...</p>
        </div>
      </main>
    );
  }

  if (!auth) {
    return (
      <AuthView
        onAuthed={(a, remember) => {
          saveAuth(a, remember);
          setAuth(a);
        }}
      />
    );
  }

  return <Workspace key={auth.username} username={auth.username} onLogout={logout} />;
}
