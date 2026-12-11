import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import LoadError from '../../components/ui/LoadError';
import { getDrills } from '../../lib/api';
import DrillDeck from './DrillDeck';

/** The learner's own mistakes from their conversations: sentences to fix, then words they missed. */
export default function MistakeDrills({ voiceInput, onScore }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  function load() {
    setError('');
    getDrills()
      .then(setData)
      .catch((e) => setError(e.message));
  }
  useEffect(load, []);

  const items = useMemo(
    () =>
      data
        ? [
            ...data.sentences.map((s) => ({ kind: 'sentence', target: s.better, said: s.said, hint: s.why })),
            ...data.words.map((w) => ({ kind: 'word', target: w.word, hint: w.tip })),
          ]
        : [],
    [data],
  );

  if (error) return <LoadError what={t('practice.mistakesWhat')} message={error} onRetry={load} />;
  if (!data) return <p className="muted">{t('common.loading')}</p>;
  if (!items.length) {
    return (
      <div className="empty">
        <b>{t('practice.noMistakes')}</b>
        <p>{t('practice.noMistakesBody')}</p>
      </div>
    );
  }
  return <DrillDeck items={items} voiceInput={voiceInput} onScore={onScore} />;
}
