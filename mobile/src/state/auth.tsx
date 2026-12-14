// Who is signed in. Mirrors frontend/src/App.jsx: swap a login saved before session tokens for a
// token, re-check the saved login once at start, sign out when the server later refuses it
// (session expired, signed out from another device, new password).
import { isSessionToken } from '@shared/apiClient';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, isAuthError } from '@/lib/api';
import { loadAuth, saveAuth, saveRemember } from '@/lib/storage';

// Where the learner signs in, as the server records it: "ios 0.2.0".
const DEVICE = `${Platform.OS} ${Constants.expoConfig?.version ?? ''}`.trim();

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

  // The server refused the token: forget it.
  const forget = useCallback(() => {
    api.setToken(null);
    saveAuth(null);
    setUsername(null);
    setStatus('signedOut');
  }, []);

  // Log out: end this device's session on the server too, so the token stops working.
  const signOut = useCallback(() => {
    api.logout().catch(() => {}); // offline: the token still expires on its own
    forget();
  }, [forget]);

  useEffect(() => {
    api.setAuthLostHandler(forget);
    (async () => {
      const saved = await loadAuth();
      if (!saved?.token) {
        setStatus('signedOut');
        return;
      }
      api.setToken(saved.token);
      try {
        if (!isSessionToken(saved.token)) {
          // A login saved before session tokens holds the password itself: swap it for a token.
          // Only remembered logins are saved, so the new one is saved the same way.
          const s = await api.upgradeSession(DEVICE);
          api.setToken(s.token);
          await saveAuth({ username: s.username, token: s.token }, true);
        }
        const me = await api.me();
        setUsername(me.username);
        setStatus('signedIn');
      } catch (e) {
        if (isAuthError(e)) {
          forget(); // expired, ended elsewhere, or a new password
        } else {
          // Offline or server down: keep the saved login; screens show their own load errors.
          setUsername(saved.username);
          setStatus('signedIn');
        }
      }
    })();
    return () => api.setAuthLostHandler(null);
  }, [forget]);

  const signIn = useCallback<AuthState['signIn']>(async (name, password, { remember, register }) => {
    const clean = name.trim();
    const s = register
      ? await api.register(clean, password, DEVICE)
      : await api.signIn(clean, password, DEVICE);
    api.setToken(s.token);
    await saveAuth({ username: s.username, token: s.token }, remember);
    await saveRemember(remember);
    setUsername(s.username);
    setStatus('signedIn');
  }, []);

  const value = useMemo(() => ({ status, username, signIn, signOut }), [status, username, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
