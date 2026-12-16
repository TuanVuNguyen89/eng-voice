// Is this app too old for the server? Asked at launch, signed in or not (an update may be what
// fixes signing in), and again each time the app comes back to the foreground, since a phone can
// keep the app open for days. Offline, the last answer stands.
import { isOlderThan } from '@shared/version';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { api } from '@/lib/api';

/** The oldest version the server accepts when this app is older than it, else null. */
export function useUpdateRequired(): string | null {
  const [minimum, setMinimum] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const check = () =>
      api
        .getClientConfig()
        .then((c) => alive && setMinimum(c.min_app_version))
        .catch(() => {});
    check();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && check());
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  const version = Constants.expoConfig?.version ?? '0';
  return minimum && isOlderThan(version, minimum) ? minimum : null;
}
