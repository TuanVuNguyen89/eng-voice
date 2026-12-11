import { SOUND_PAIRS } from '@shared/drills';
import DrillDeck from './DrillDeck';

const ITEMS = SOUND_PAIRS.map((p) => ({ kind: 'pair', target: p.word, pair: p.pair, hint: p.tip }));

/** Pairs of words Vietnamese speakers often confuse ("think / sink"): say the first one. */
export default function SoundPairs({ voiceInput, onScore }) {
  return <DrillDeck items={ITEMS} voiceInput={voiceInput} onScore={onScore} />;
}
