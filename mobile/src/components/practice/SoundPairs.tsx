// Pairs of words Vietnamese speakers often confuse ("think / sink"): say the first one.
import { SOUND_PAIRS } from '@shared/drills';
import DrillDeck, { type DrillItem } from './DrillDeck';

const ITEMS: DrillItem[] = SOUND_PAIRS.map((p) => ({
  kind: 'pair',
  target: p.word,
  pair: p.pair,
  hint: p.tip,
}));

export default function SoundPairs({ onScore }: { onScore: (score: number) => void }) {
  return <DrillDeck items={ITEMS} onScore={onScore} />;
}
