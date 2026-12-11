import { scoreTone } from '@shared/score';

/** A score 0-100 in a small coloured pill: green from 85, amber from 60, red below (@shared/score). */
export default function ScorePill({ score, children, label }) {
  if (score === null || score === undefined) return null;
  return (
    <span className={`score ${scoreTone(score)}`} aria-label={label}>
      {children ?? score}
    </span>
  );
}
