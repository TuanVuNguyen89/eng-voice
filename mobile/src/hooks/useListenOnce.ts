// One sentence of listening for Practice and Fix mistakes. Stops when the learner leaves the tab.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { listenOnce, stopListening } from '@/speech';

export function useListenOnce() {
  const [listening, setListening] = useState(false);

  useFocusEffect(useCallback(() => stopListening, []));

  /** Resolves with what was heard; rejects with an Error whose message the learner can read. */
  const listen = useCallback(async () => {
    setListening(true);
    try {
      return await listenOnce();
    } finally {
      setListening(false);
    }
  }, []);

  return { listening, listen };
}
