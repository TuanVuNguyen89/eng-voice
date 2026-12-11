import { useEffect, useRef, useState } from 'react';
import { compareWords } from '@shared/words';
import { listenOnceWith } from '../../lib/speech';

/**
 * Reading one sentence aloud for Sao to check. check(target) listens once and compares what was
 * heard with the target word by word. result: compareWords() output plus `heard` (as heard), or null.
 * error: the failure (an Error, translated with voiceErrorText).
 */
export function useReadAloud(voiceInput) {
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  async function check(target) {
    if (!target.trim()) return null;
    setError(null);
    setListening(true);
    try {
      const said = await listenOnceWith(voiceInput);
      const r = { ...compareWords(target, said), heard: said };
      if (alive.current) setResult(r);
      return r;
    } catch (e) {
      if (alive.current) setError(e);
      return null;
    } finally {
      if (alive.current) setListening(false);
    }
  }

  function reset() {
    setResult(null);
    setError(null);
  }

  return { listening, result, error, check, reset };
}
