// The signed-in learner's notebook, shared by every screen (the mobile twin of the web's
// state/vocab.jsx): the Notebook tab and its review, the Save buttons in Talk and Practice,
// and the due count on the tab. items: null until the first load (error says why it failed).
import type { Grade, NewVocabItem, VocabItem } from '@shared/apiClient';
import { vocabKey } from '@shared/vocab';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { api } from '@/lib/api';
import { useAuth } from '@/state/auth';

const TICK_MS = 60 * 1000; // how often "due now" is re-checked while the app stays open

export interface VocabState {
  items: VocabItem[] | null;
  error: string;
  now: number;
  load: () => Promise<void>;
  add: (entry: NewVocabItem) => Promise<VocabItem>;
  remove: (id: string) => Promise<void>;
  review: (id: string, grade: Grade) => Promise<VocabItem>;
  explain: (id: string) => Promise<VocabItem>;
  isSaved: (text: string) => boolean;
}

const VocabContext = createContext<VocabState | null>(null);

export function VocabProvider({ children }: { children: ReactNode }) {
  const { status, username } = useAuth();
  const owner = status === 'signedIn' ? username : null;
  // Tagged with the learner it was loaded for: someone else signing in never sees this notebook.
  const [state, setState] = useState<{ owner: string | null; items: VocabItem[] | null; error: string }>({
    owner: null,
    items: null,
    error: '',
  });
  const mine = state.owner === owner;
  const items = mine ? state.items : null;
  const error = mine ? state.error : '';
  const [now, setNow] = useState(() => Date.now());

  const setItems = useCallback(
    (update: (list: VocabItem[] | null) => VocabItem[] | null) =>
      setState((s) => ({ ...s, items: update(s.items) })),
    [],
  );

  const fetchFor = useCallback(
    (who: string) =>
      api
        .listVocab()
        .then((res) => setState({ owner: who, items: res.items, error: '' }))
        .catch((e: Error) => setState({ owner: who, items: null, error: e.message })),
    [],
  );
  const load = useCallback(async () => {
    if (owner) await fetchFor(owner);
  }, [owner, fetchFor]);

  useEffect(() => {
    if (owner) fetchFor(owner);
  }, [owner, fetchFor]);

  // "Due" changes with time: tick every minute, and when the app comes back to the front.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setNow(Date.now()));
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  const replace = useCallback(
    (item: VocabItem) => setItems((list) => list && list.map((i) => (i.id === item.id ? item : i))),
    [setItems],
  );

  const add = useCallback(
    async (entry: NewVocabItem) => {
      const item = await api.addVocab(entry);
      setItems((list) => (!list || list.some((i) => i.id === item.id) ? list : [item, ...list]));
      if (!items) load(); // the list never loaded: fetch it now that the server answers
      return item;
    },
    [items, load, setItems],
  );

  const remove = useCallback(
    async (id: string) => {
      await api.deleteVocab(id);
      setItems((list) => list && list.filter((i) => i.id !== id));
    },
    [setItems],
  );

  const review = useCallback(
    async (id: string, grade: Grade) => {
      const item = await api.reviewVocab(id, grade);
      replace(item);
      setNow(Date.now());
      return item;
    },
    [replace],
  );

  const explain = useCallback(
    async (id: string) => {
      const item = await api.explainVocab(id);
      replace(item);
      return item;
    },
    [replace],
  );

  const savedKeys = useMemo(() => new Set((items || []).map((i) => vocabKey(i.text))), [items]);
  const isSaved = useCallback((text: string) => savedKeys.has(vocabKey(text)), [savedKeys]);

  const value = useMemo(
    () => ({ items, error, now, load, add, remove, review, explain, isSaved }),
    [items, error, now, load, add, remove, review, explain, isSaved],
  );
  return <VocabContext.Provider value={value}>{children}</VocabContext.Provider>;
}

/** null outside a VocabProvider (Save buttons then hide themselves). */
export const useVocab = () => useContext(VocabContext);
