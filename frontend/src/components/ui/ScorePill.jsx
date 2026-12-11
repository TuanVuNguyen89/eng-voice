/** A score 0-100 in a small coloured pill: green from 85, amber from 60, red below. */
export function scoreTone(score) {
  if (score >= 85) return 'good';
  if (score >= 60) return 'warm';
  return 'bad';
}

export default function ScorePill({ score, children, label }) {
  if (score === null || score === undefined) return null;
  return (
    <span className={`score ${scoreTone(score)}`} aria-label={label}>
      {children ?? score}
    </span>
  );
}
