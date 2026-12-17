import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Whether the browser lets Sao use the microphone, kept up to date.
 * state: 'granted' | 'prompt' | 'denied' | 'unknown' (the browser cannot say, e.g. older Safari).
 * blocked: the browser said no (from the Permissions API, or a 'not-allowed' error: markBlocked()).
 * allowedAgain: the microphone was blocked and is now allowed (to say "it works now" once).
 * retry(): asks for the microphone again; resolves true when it works now.
 */
export function useMicPermission() {
  const [state, setState] = useState('unknown');
  const [allowedAgain, setAllowedAgain] = useState(false);
  const blockedRef = useRef(false);

  const update = useCallback((next) => {
    if (next === 'granted' && blockedRef.current) setAllowedAgain(true);
    blockedRef.current = next === 'denied';
    if (next === 'denied') setAllowedAgain(false);
    setState(next);
  }, []);

  useEffect(() => {
    let status = null;
    let live = true;
    navigator.permissions
      ?.query({ name: 'microphone' })
      .then((s) => {
        if (!live) return;
        status = s;
        update(s.state);
        s.onchange = () => update(s.state); // the learner changed it in the address bar
      })
      .catch(() => {}); // Firefox before 2024, older Safari: 'unknown' until something fails
    return () => {
      live = false;
      if (status) status.onchange = null;
    };
  }, [update]);

  /** A recognizer or recording failed with 'not-allowed'. */
  const markBlocked = useCallback(() => update('denied'), [update]);

  const retry = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((tr) => tr.stop());
      update('granted');
      return true;
    } catch {
      update('denied');
      return false;
    }
  }, [update]);

  const dismissAllowed = useCallback(() => setAllowedAgain(false), []);

  return { state, blocked: state === 'denied', allowedAgain, dismissAllowed, markBlocked, retry };
}

/** The voice error codes that mean "the browser said no to the microphone". */
export const isMicBlockedError = (error) =>
  error?.code === 'not-allowed' || error?.code === 'service-not-allowed';
