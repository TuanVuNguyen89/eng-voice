// Says a word or sentence with the learner's chosen voice and speed (Settings).
import { useCallback } from 'react';
import { speak } from '@/lib/speech';
import { usePrefs } from '@/state/prefs';

export function useSay() {
  const { prefs } = usePrefs();
  const { voiceName, rate } = prefs;
  return useCallback((text: string) => speak(text, { voiceName, rate }), [voiceName, rate]);
}
