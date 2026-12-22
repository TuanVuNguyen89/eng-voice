import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import TopicLabel from '../../components/learning/TopicLabel';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import { sessionTopicName } from '../../i18n/content';
import { agoText } from '../../i18n/format';

/**
 * "Pick up where you left off" on Talk's start screen: the topic or role-play, how many sentences,
 * how long ago (on the topic's line, so the heading keeps one line on a phone), Sao's last line,
 * and Continue. The ✕ hides it for good (the conversation stays in
 * Progress). session: from GET /sessions/latest.
 */
export default function ResumeCard({ session, onContinue, onDismiss }) {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000); // "5 minutes ago" keeps up
    return () => clearInterval(timer);
  }, []);

  const scenario = session.scenario;
  const subject = { id: scenario?.id || session.topic_id, name: sessionTopicName(t, session) };
  const goals = scenario?.goals?.length || 0;

  return (
    <section className="resume" aria-labelledby={titleId}>
      <div className="resume-head">
        <h2 id={titleId} className="resume-title">
          {t('resume.title')}
        </h2>
        <button
          type="button"
          className="icon-btn resume-x press"
          aria-label={t('resume.dismiss')}
          onClick={onDismiss}
        >
          <Icon name="x" size="sm" />
        </button>
      </div>
      <p className="resume-meta">
        <TopicLabel topic={subject} scenario={Boolean(scenario)} />
        <span>{t('resume.turns', { count: session.turns })}</span>
        {goals > 0 && (
          <span>{t('resume.goals', { done: scenario.goals_done?.length || 0, total: goals })}</span>
        )}
        <span className="resume-ago">{agoText(i18n.language, session.last_active_at, now)}</span>
      </p>
      {session.last_reply && (
        <p className="resume-quote">
          <b>{t('resume.sao')}:</b> “{session.last_reply}”
        </p>
      )}
      <div>
        <Button
          icon="arrow"
          onClick={() => onContinue(session.id, session.topic_id, scenario?.id)}
          aria-label={t('resume.goLabel', { name: subject.name })}
        >
          {t('resume.go')}
        </Button>
      </div>
    </section>
  );
}
