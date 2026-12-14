// Reading one sentence aloud for Sao to check (the mobile twin of the web's useReadAloud.js).
// check(target) listens once and compares what was heard with the target word by word.
// result: compareWords() output plus `heard`, or null. error: a sentence the learner can read.
// level (0-1) follows the voice while listening. Listening stops when the tab loses focus.
import { compareWords } from '@shared/words';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { micOpened, perfect } from '@/lib/haptics';
import { listenOnce, stopListening } from '@/lib/speech';

export type Reading = ReturnType<typeof compareWords> & { heard: string };

export function useReadAloud() {
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<Reading | null>(null);
  const [error, setError] = useState('');
  const [level] = useState(() => new Animated.Value(0));
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useFocusEffect(useCallback(() => stopListening, []));

  async function check(target: string) {
    if (!target.trim() || listening) return null;
    setError('');
    setListening(true);
    micOpened();
    try {
      const heard = await listenOnce({ onLevel: (l) => level.setValue(l) });
      const r = { ...compareWords(target, heard), heard };
      if (r.score === 100) perfect();
      if (alive.current) setResult(r);
      return r;
    } catch (e) {
      if (alive.current) setError((e as Error).message);
      return null;
    } finally {
      level.setValue(0);
      if (alive.current) setListening(false);
    }
  }

  const reset = useCallback(() => {
    setResult(null);
    setError('');
  }, []);

  return { listening, result, error, level, check, reset };
}
