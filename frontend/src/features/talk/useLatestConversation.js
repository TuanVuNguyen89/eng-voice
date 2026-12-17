import { useCallback, useEffect, useRef, useState } from 'react';
import { endSession, getLatestSession } from '../../lib/api';

/**
 * The unfinished conversation the start screen offers to continue (GET /sessions/latest), fetched
 * each time the start screen shows. dismiss() ends it on the server, so it is not offered again.
 * latest: null while loading, when there is none, or when the request fails (offline).
 */
export function useLatestConversation() {
  const [latest, setLatest] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const current = useRef(null);
  current.current = latest;

  useEffect(() => {
    let live = true;
    getLatestSession()
      .then((s) => live && setLatest(s || null))
      .catch(() => {}); // the card is a shortcut: without it, Start still works
    return () => {
      live = false;
    };
  }, []);

  const dismiss = useCallback(() => {
    const id = current.current?.id;
    if (!id) return;
    setLatest(null);
    setDismissed(true);
    endSession(id).catch(() => {}); // at worst it is offered once more
  }, []);

  return { latest, dismissed, dismiss };
}
