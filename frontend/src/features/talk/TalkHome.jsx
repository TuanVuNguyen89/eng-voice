import { useTranslation } from 'react-i18next';
import Scene from '../../components/brand/Scene';
import GoalRing from '../../components/learning/GoalRing';
import TopicLabel from '../../components/learning/TopicLabel';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import ResumeCard from './ResumeCard';
import { useLatestConversation } from './useLatestConversation';

/**
 * Talk's start screen: one question, one black button, and a line of small links (the topic,
 * today's count, cards to review). Sao waits on the hill. Under them, the unfinished
 * conversation to pick up, if there is one.
 */
export default function TalkHome({
  username,
  topic,
  todayTurns,
  dailyGoal,
  dueCount,
  error,
  onStart,
  onPickTopic,
  onReview,
  onContinue,
}) {
  const { t } = useTranslation();
  const resume = useLatestConversation();
  return (
    <>
      <Scene sao={{ x: 20, y: 12, size: 96 }} say={t('home.hello', { name: username })} />
      <div className="screen-scroll">
        <section className="hero center" data-stagger>
          <Badge withSao live="ready">
            {t('home.badge')}
          </Badge>
          <h1 className="h1">
            {t('home.title')}
            <em>{t('home.accent')}</em>
          </h1>
          <p className="lede">{t('home.lede')}</p>
          <div>
            <Button size="lg" icon="mic" onClick={onStart} disabled={!topic}>
              {t('home.start')}
            </Button>
          </div>
          <div className="small-links">
            {topic && (
              <button type="button" className="small-link press" onClick={onPickTopic} aria-haspopup="dialog">
                <TopicLabel topic={topic} />
                <Icon name="down" size="sm" />
                <span className="sr-only">, {t('talk.changeTopic')}</span>
              </button>
            )}
            {todayTurns !== undefined && <GoalRing count={todayTurns} goal={dailyGoal} />}
            {dueCount > 0 && (
              <button type="button" className="small-link press" onClick={onReview}>
                {t('home.toReview', { count: dueCount })}
                <Icon name="arrow" size="sm" />
              </button>
            )}
          </div>
          {resume.latest && (
            <ResumeCard session={resume.latest} onContinue={onContinue} onDismiss={resume.dismiss} />
          )}
          <p className="resume-gone" role="status">
            {resume.dismissed ? t('resume.dismissed') : ''}
          </p>
          {error && (
            <p className="notice" role="alert">
              {error}
            </p>
          )}
        </section>
      </div>
    </>
  );
}
