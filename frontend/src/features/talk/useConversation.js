import { useCallback, useRef, useState } from 'react';
import { createRolePlay, createSession, deleteSession, endSession, hasTurns } from '../../lib/api';

// A conversation the learner never spoke in is not kept: it is dropped when they move on.
async function discardIfEmpty(id) {
  if (!id) return;
  try {
    const r = await hasTurns(id);
    if (!r.has_turns) await deleteSession(id);
  } catch {
    /* keep it if the check fails */
  }
}

/**
 * The open conversation in Talk: which session, its topic or role-play, and whether the learner
 * has spoken in it yet. `session` is null while Talk shows its start screen.
 * session: { id, topicId, scenarioId, fresh } (fresh: just created, so Sao speaks its opening line)
 */
export function useConversation() {
  const [session, setSession] = useState(null);
  const [spoke, setSpoke] = useState(false);
  const [error, setError] = useState('');
  const sessionRef = useRef(null);
  sessionRef.current = session;

  const begin = useCallback(async (create, scenarioId) => {
    setError('');
    discardIfEmpty(sessionRef.current?.id);
    try {
      const s = await create();
      setSession({ id: s.id, topicId: s.topic_id, scenarioId: scenarioId || null, fresh: true });
      setSpoke(false);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    }
  }, []);

  /** A free conversation on a topic. */
  const start = useCallback((topicId) => begin(() => createSession(topicId)), [begin]);

  /** A role-play: Sao plays a part and the learner completes its goals. */
  const startRolePlay = useCallback(
    (scenarioId) => begin(() => createRolePlay(scenarioId), scenarioId),
    [begin],
  );

  /** The same topic or role-play again, as a new conversation. */
  const restart = useCallback(() => {
    const s = sessionRef.current;
    if (!s) return Promise.resolve(false);
    return s.scenarioId ? startRolePlay(s.scenarioId) : start(s.topicId);
  }, [start, startRolePlay]);

  /** Continue a saved conversation (from Progress). */
  const open = useCallback((id, topicId, scenarioId) => {
    if (id !== sessionRef.current?.id) discardIfEmpty(sessionRef.current?.id);
    setSession({ id, topicId, scenarioId: scenarioId || null, fresh: false });
    setSpoke(true);
    setError('');
  }, []);

  /** Back to the start screen. */
  const leave = useCallback(() => {
    discardIfEmpty(sessionRef.current?.id);
    setSession(null);
    setSpoke(false);
  }, []);

  /**
   * Done with this conversation (after its review): it is ended on the server first, so the
   * start screen does not offer it again; then back to the start screen.
   * again: start the same topic or role-play once more instead.
   */
  const finish = useCallback(
    async ({ again = false } = {}) => {
      const id = sessionRef.current?.id;
      if (id) await endSession(id).catch(() => {}); // at worst it is offered once more
      return again ? restart() : leave();
    },
    [leave, restart],
  );

  return { session, spoke, setSpoke, error, start, startRolePlay, restart, open, leave, finish };
}
