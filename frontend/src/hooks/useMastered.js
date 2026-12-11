import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addMastered, getMastered } from '../lib/api';
import { addLocal, applyServer, cacheFor, nextUpload } from '@shared/mastered';
import { loadMasteredCache, saveMasteredCache } from '../lib/storage';

/**
 * The signed-in learner's mastered practice sentences, shared by all their devices.
 * Shows this browser's copy at once, then catches up with the server; sentences mastered
 * offline are sent when the connection is back (or on the next visit).
 */
export function useMastered(username) {
  const [cache, setCache] = useState(() => cacheFor(loadMasteredCache(), username));
  const cacheRef = useRef(cache);
  const busy = useRef(false);

  const commit = useCallback((next) => {
    cacheRef.current = next;
    saveMasteredCache(next);
    setCache(next);
  }, []);

  const sync = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      // Read once, then send whatever is pending (including sentences mastered meanwhile).
      let first = true;
      while (first || cacheRef.current.pending.length) {
        first = false;
        const sent = nextUpload(cacheRef.current);
        const res = sent.length ? await addMastered(sent) : await getMastered();
        commit(applyServer(cacheRef.current, res.sentences, sent));
      }
    } catch {
      /* offline or server trouble: pending sentences wait for the next sync */
    } finally {
      busy.current = false;
    }
  }, [commit]);

  useEffect(() => {
    sync();
    window.addEventListener('online', sync);
    return () => window.removeEventListener('online', sync);
  }, [sync]);

  const mark = useCallback(
    (text) => {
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
