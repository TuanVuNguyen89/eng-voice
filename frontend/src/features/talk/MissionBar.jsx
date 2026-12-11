import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';

/**
 * A role-play's goals under the title, ticked as the learner reaches them.
 * aiEnabled: goals are checked by the AI; without it they are a guide only.
 */
export default function MissionBar({ scenario, aiEnabled, onReview }) {
  const { t } = useTranslation();
  const done = new Set(scenario.goals_done || []);
  const complete = aiEnabled && scenario.goals.length > 0 && done.size >= scenario.goals.length;
  return (
    <section className="mission" aria-label={t('talk.goals')}>
      <ol className="mission-goals">
        {scenario.goals.map((goal, i) => (
          <li key={goal} className={done.has(i) ? 'done' : ''}>
            <span className="goal-mark" aria-hidden="true">
              {done.has(i) ? <Icon name="check" size="sm" /> : i + 1}
            </span>
            {goal}
            {done.has(i) && <span className="sr-only"> ({t('talk.goalDone')})</span>}
          </li>
        ))}
      </ol>
      {!aiEnabled && <p className="mission-note">{t('talk.goalsGuide')}</p>}
      {complete && (
        <div className="mission-done" role="status">
          <Icon name="sparkle" size="sm" />
          {t('talk.missionComplete')}
          {onReview && (
            <Button variant="text" onClick={onReview}>
              {t('talk.seeReview')}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
