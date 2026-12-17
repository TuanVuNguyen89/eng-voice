import { useTranslation } from 'react-i18next';

const R = 9;
const C = 2 * Math.PI * R;

/** Today's sentences against the daily goal: a small ring that fills up, then turns green. */
export default function GoalRing({ count, goal }) {
  const { t } = useTranslation();
  const done = count >= goal;
  const part = Math.min(1, goal ? count / goal : 0);
  return (
    <span
      className={`goal ${done ? 'done' : ''}`}
      role="img"
      aria-label={done ? t('home.goalDone') : t('home.goalLabel', { count, goal })}
    >
      <svg className="goal-ring" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r={R} className="goal-track" />
        <circle
          cx="12"
          cy="12"
          r={R}
          className="goal-fill"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - part)}
        />
      </svg>
      {done ? t('home.goalDone') : t('home.goal', { count, goal })}
    </span>
  );
}
