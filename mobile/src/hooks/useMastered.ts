// The signed-in learner's mastered practice sentences, shared with their other devices and the web.
// Shows the phone's copy at once, then catches up with the server; sentences mastered offline
// are sent the next time the app comes to the front.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { addLocal, applyServer, cacheFor, nextUpload, type MasteredCache } from '@shared/mastered';
import { api } from '@/lib/api';
import { useAuth } from '@/state/auth';
import { loadMasteredCache, saveMasteredCache } from '@/lib/storage';

export function useMastered() {
  const { username } = useAuth();
  const owner = username ?? '';
  const [cache, setCache] = useState<MasteredCache>(() => cacheFor(null, owner));
  const cacheRef = useRef(cache);
  const busy = useRef(false);
  const loaded = useRef(false); // the saved copy has been read: from now on it may be overwritten

  const commit = useCallback((next: MasteredCache) => {
    cacheRef.current = next;
    if (loaded.current) saveMasteredCache(next);
    setCache(next);
  }, []);

  const sync = useCallback(async () => {
    if (busy.current || !loaded.current) return;
    busy.current = true;
    try {
      // Read once, then send whatever is pending (including sentences mastered meanwhile).
      let first = true;
      while (first || cacheRef.current.pending.length) {
        first = false;
        const sent = nextUpload(cacheRef.current);
        const res = sent.length ? await api.addMastered(sent) : await api.getMastered();
        commit(applyServer(cacheRef.current, res.sentences, sent));
      }
    } catch {
      /* offline or server trouble: pending sentences wait for the next sync */
    } finally {
      busy.current = false;
    }
  }, [commit]);

  useEffect(() => {
    if (!owner) return undefined;
    let cancelled = false;
    loaded.current = false;
    loadMasteredCache().then((saved) => {
      if (cancelled) return;
      // Anything this account mastered while the copy was loading is kept.
      let next = cacheFor(saved, owner);
      if (cacheRef.current.owner === owner) {
        for (const text of cacheRef.current.pending) next = addLocal(next, text);
      }
      loaded.current = true;
      commit(next);
      sync();
    });
    const sub = AppState.addEventListener('change', (state) => state === 'active' && sync());
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [owner, commit, sync]);

  const mark = useCallback(
    (text: string) => {
      const next = addLocal(cacheRef.current, text);
      if (next === cacheRef.current) return;
      commit(next);
      sync();
    },
    [commit, sync],
  );

  const mastered = useMemo(() => new Set(cache.items), [cache.items]);
  return { mastered, mark };
}
