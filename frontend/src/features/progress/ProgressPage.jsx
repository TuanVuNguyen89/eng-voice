import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Mascot from '../../components/brand/Mascot';
import Scene from '../../components/brand/Scene';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/ui/Button';
import LoadError from '../../components/ui/LoadError';
import Stat from '../../components/ui/Stat';
import { dateText } from '../../i18n/format';
import ActivityChart from './ActivityChart';
import ConversationDetail from './ConversationDetail';
import ConversationList from './ConversationList';
import LevelResult from './LevelResult';
import './progress.css';

/**
 * The Progress screen: the learner's level, a note from Sao, their numbers, the last 14 days,
 * and every saved conversation (which opens in place, and can be continued in Talk).
 * progress: from useProgress(); placement: { latest, history } of the level test.
 * openId: the conversation open in place (its own address, /progress/c/<id>); onOpen(id | null).
 */
export default function ProgressPage({
  progress,
  placement,
  lang,
  openId,
  onOpen,
  onCloseConversation,
  onTakeTest,
  onContinue,
}) {
  const { t, i18n } = useTranslation();
  const [showLevel, setShowLevel] = useState(false);
  const latest = placement?.latest;
  const data = progress.data;

  if (openId) {
    return (
      <>
        <Scene height="low" />
        <div className="screen-scroll">
          <ConversationDetail id={openId} lang={lang} onBack={onCloseConversation} onContinue={onContinue} />
        </div>
      </>
    );
  }

  return (
    <div className="screen-scroll has-footer">
      <div className="page" data-stagger>
        <PageHeader
          title={t('progress.title')}
          accent={
            latest
              ? t('progress.level', { level: latest.level, name: t(`level.name.${latest.level}`) })
              : t('progress.noLevel')
          }
        >
          <Button variant={latest ? 'ghost' : 'primary'} onClick={onTakeTest} aria-haspopup="dialog">
            {latest ? t('progress.retake') : t('progress.findLevel')}
          </Button>
        </PageHeader>

        {data && <SaoNote data={data} focus={latest?.focus?.[0]} />}
        {progress.error && (
          <LoadError what={t('progress.what')} message={progress.error} onRetry={progress.reload} />
        )}

        {data && (
          <div className="stats">
            <Stat tone="flame" value={data.streak} label={t('progress.streak', { count: data.streak })} />
            <Stat value={data.today_turns} label={t('progress.todayTurns')} />
            <Stat tone="blue" value={data.avg_score_7d ?? '—'} label={t('progress.avg7')} />
            <Stat value={data.total_turns} label={t('progress.total')} />
          </div>
        )}
        {data && <ActivityChart days={data.days} />}

        {latest && (
          <section className="level-panel panel">
            <button
              type="button"
              className="level-toggle"
              aria-expanded={showLevel}
              onClick={() => setShowLevel((v) => !v)}
            >
              <span className="level-code">{latest.level}</span>
              <span className="level-text">
                <b>{t('progress.levelDetails')}</b>
                <span className="muted">
                  {t('progress.tested', { date: dateText(i18n.language, latest.created_at) })} ·{' '}
                  {t('progress.practiceAt', { level: t(`level.practice.${latest.practice_level}`) })}
                </span>
              </span>
              <span className="muted">{showLevel ? t('common.hide') : t('common.show')}</span>
            </button>
            {showLevel && <LevelResult result={latest} />}
          </section>
        )}

        <ConversationList onOpen={onOpen} onDeleted={progress.reload} />
      </div>
      <Scene height="footer" />
    </div>
  );
}

/** A short note from Sao about the learner's practice, from their own numbers. */
function SaoNote({ data, focus }) {
  const { t } = useTranslation();
  let note;
  if (data.total_turns === 0) note = t('progress.note.new');
  else if (data.today_turns > 0) note = t('progress.note.today', { count: data.today_turns });
  else if (data.streak > 0) note = t('progress.note.keep', { count: data.streak });
  else note = t('progress.note.back');
  return (
    <div className="sao-note panel">
      <span className="sao-note-face">
        <Mascot size={26} decorative />
      </span>
      <p>
        <b>{t('progress.note.from')}</b> {note}
        {focus && <> {t('progress.note.focus', { focus })}</>}
      </p>
    </div>
  );
}
