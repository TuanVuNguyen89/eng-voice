import { useCallback, useEffect, useState } from 'react';
import { getProgress } from '../lib/api';

/**
 * The learner's progress from /api/progress: streak, today's sentences, averages and the last
 * 14 days. data is null until loaded; reload() fetches it again (after practising, deleting...).
 */
export function useProgress() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(() => {
    getProgress()
      .then((d) => {
        setData(d);
        setError('');
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(reload, [reload]);

  return { data, error, reload };
}
