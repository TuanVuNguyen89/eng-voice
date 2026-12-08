// Practice sentences the learner has read at 100% on this phone (like the web, kept on the device).
import { useCallback, useEffect, useState } from 'react';
import { loadMastered, saveMastered } from '@/storage';

export function useMastered() {
  const [mastered, setMastered] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let cancelled = false;
    loadMastered().then((set) => !cancelled && setMastered(set));
    return () => {
      cancelled = true;
    };
  }, []);

  const mark = useCallback((text: string) => {
    setMastered((current) => {
      if (current.has(text)) return current;
      const next = new Set(current).add(text);
      saveMastered(next);
      return next;
    });
  }, []);

  return { mastered, mark };
}
