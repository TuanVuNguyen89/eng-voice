import { dueItems } from '@shared/vocab';
import { useVocab } from '../vocab';

// The number of notebook cards due for review, on the Notebook tab.
export default function DueBadge() {
  const vocab = useVocab();
  const count = vocab?.items ? dueItems(vocab.items, vocab.now).length : 0;
  if (!count) return null;
  return (
    <span className="tab-badge">
      {count > 99 ? '99+' : count}
      <span className="sr-only"> due</span>
    </span>
  );
}
