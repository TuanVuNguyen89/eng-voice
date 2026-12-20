import { useMemo } from 'react';
import { SOUND_PAIRS } from '@shared/drills';
import DrillDeck from './DrillDeck';

/**
 * Pairs of words Vietnamese speakers often confuse ("think / sink"): say the first one.
 * explainLang: the language of the tips ('vi' or 'en').
 */
export default function SoundPairs({ voiceInput, explainLang, onScore }) {
  const items = useMemo(
    () =>
      SOUND_PAIRS.map((p) => ({
        kind: 'pair',
        target: p.word,
        pair: p.pair,
        hint: explainLang === 'vi' ? p.tip_vi : p.tip,
      })),
    [explainLang],
  );
  return <DrillDeck items={items} voiceInput={voiceInput} onScore={onScore} />;
}
