// Who is signed in. Mirrors frontend/src/App.jsx: re-check a saved login once at start,
// sign out when the server later refuses it (e.g. the password was changed).
import { makeToken } from '@shared/apiClient';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, isAuthError } from '@/api';
import { loadAuth, saveAuth, saveRemember } from '@/storage';

type Status = 'checking' | 'signedOut' | 'signedIn';

interface AuthState {
  status: Status;
  username: string | null;
  /** Logs in (or signs up first when `register` is true). Throws with a message to show. */
  signIn: (
    username: string,
    password: string,
    opts: { remember: boolean; register: boolean },
  ) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('checking');
  const [username, setUsername] = useState<string | null>(null);

  const signOut = useCallback(() => {
    api.setToken(null);
    saveAuth(null);
    setUsername(null);
    setStatus('signedOut');
  }, []);

  useEffect(() => {
    api.setAuthLostHandler(signOut);
    (async () => {
      const saved = await loadAuth();
      if (!saved?.token) {
        setStatus('signedOut');
        return;
      }
      api.setToken(saved.token);
      try {
        const me = await api.login();
        setUsername(me.username);
        setStatus('signedIn');
      } catch (e) {
        if (isAuthError(e)) {
          signOut(); // old or changed password
        } else {
          // Offline or server down: keep the saved login; screens show their own load errors.
          setUsername(saved.username);
          setStatus('signedIn');
        }
      }
    })();
    return () => api.setAuthLostHandler(null);
  }, [signOut]);

  const signIn = useCallback<AuthState['signIn']>(async (name, password, { remember, register }) => {
    const clean = name.trim();
    if (register) await api.register(clean, password);
    const token = makeToken(clean, password);
    api.setToken(token);
    try {
      const me = await api.login();
      await saveAuth({ username: me.username, token }, remember);
      await saveRemember(remember);
      setUsername(me.username);
      setStatus('signedIn');
    } catch (e) {
      api.setToken(null);
      throw e;
    }
  }, []);

  const value = useMemo(() => ({ status, username, signIn, signOut }), [status, username, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
