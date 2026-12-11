import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { addVocab, deleteVocab, explainVocab, listVocab, reviewVocab } from '../lib/api';
import { vocabKey } from '@shared/vocab';

const VocabContext = createContext(null);
const TICK_MS = 60 * 1000; // how often "due now" is re-checked while the app stays open

/**
 * The signed-in learner's notebook, shared by every view: the Notebook tab, its review,
 * the "Save" buttons in Chat, reviews and Fix mistakes, and the due count on the tab.
 * items: null until the first load (error says why it failed).
 */
export function VocabProvider({ children }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await listVocab();
      setItems(res.items);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [load]);

  const replace = useCallback(
    (item) => setItems((list) => list && list.map((i) => (i.id === item.id ? item : i))),
    [],
  );

  const add = useCallback(
    async (entry) => {
      const item = await addVocab(entry);
      setItems((list) => {
        if (!list) return list;
        return list.some((i) => i.id === item.id) ? list : [item, ...list];
      });
      if (!items) load(); // the list never loaded: fetch it now that the server answers
      return item;
    },
    [items, load],
  );

  const remove = useCallback(async (id) => {
    await deleteVocab(id);
    setItems((list) => list && list.filter((i) => i.id !== id));
  }, []);

  const review = useCallback(
    async (id, grade) => {
      const item = await reviewVocab(id, grade);
      replace(item);
      setNow(Date.now());
      return item;
    },
    [replace],
  );

  const explain = useCallback(
    async (id) => {
      const item = await explainVocab(id);
      replace(item);
      return item;
    },
    [replace],
  );

  const savedKeys = useMemo(() => new Set((items || []).map((i) => vocabKey(i.text))), [items]);
  const isSaved = useCallback((text) => savedKeys.has(vocabKey(text)), [savedKeys]);

  const value = useMemo(
    () => ({ items, error, now, load, add, remove, review, explain, isSaved }),
    [items, error, now, load, add, remove, review, explain, isSaved],
  );
  return createElement(VocabContext.Provider, { value }, children);
}

// null outside a VocabProvider (the Save buttons then hide themselves).
export const useVocab = () => useContext(VocabContext);
