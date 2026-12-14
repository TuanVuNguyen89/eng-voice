// The learner's progress from /api/progress (streak, today's sentences, averages, the last 14 days),
// shared by the header's streak and the Progress tab. reload() after practising or deleting.
// Also the latest level test, for the Progress tab and the level hint in Practice.
import type { PlacementResult, Progress } from '@shared/apiClient';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { api } from '@/lib/api';
import { useAuth } from '@/state/auth';

export interface ProgressState {
  data: Progress | null;
  error: string;
  reload: () => void;
  placement: PlacementResult | null;
  setPlacement: (result: PlacementResult) => void;
}

const ProgressContext = createContext<ProgressState>({
  data: null,
  error: '',
  reload: () => {},
  placement: null,
  setPlacement: () => {},
});

interface Loaded {
  owner: string | null;
  data: Progress | null;
  error: string;
  placement: PlacementResult | null;
}

const EMPTY: Loaded = { owner: null, data: null, error: '', placement: null };

// The state for this learner: what is loaded if it is theirs, else a fresh start.
const forOwner = (s: Loaded, who: string): Loaded => (s.owner === who ? s : { ...EMPTY, owner: who });

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { status, username } = useAuth();
  const owner = status === 'signedIn' ? username : null;
  const [state, setState] = useState<Loaded>(EMPTY);
  const mine = state.owner === owner;

  const fetchFor = useCallback((who: string) => {
    api
      .getProgress()
      .then((data) => setState((s) => ({ ...forOwner(s, who), data, error: '' })))
      .catch((e: Error) => setState((s) => ({ ...forOwner(s, who), error: e.message })));
  }, []);

  useEffect(() => {
    if (!owner) return;
    fetchFor(owner);
    api
      .getPlacement()
      .then((p) => setState((s) => ({ ...forOwner(s, owner), placement: p.latest })))
      .catch(() => {}); // no level yet, or offline: the Progress tab offers the test
  }, [owner, fetchFor]);

  // Today's numbers change at midnight and after practice on another device.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && owner && fetchFor(owner));
    return () => sub.remove();
  }, [owner, fetchFor]);

  const reload = useCallback(() => {
    if (owner) fetchFor(owner);
  }, [owner, fetchFor]);
  const setPlacement = useCallback(
    (result: PlacementResult) => setState((s) => ({ ...s, placement: result })),
    [],
  );

  const value = useMemo(
    () => ({
      data: mine ? state.data : null,
      error: mine ? state.error : '',
      placement: mine ? state.placement : null,
      reload,
      setPlacement,
    }),
    [mine, state, reload, setPlacement],
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export const useProgress = () => useContext(ProgressContext);
