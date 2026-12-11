import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon';
import ScorePill from '../ui/ScorePill';
import ListenButton from './ListenButton';
import SaveButton from './SaveButton';

const toScore = (raw) =>
  raw !== null && raw !== undefined && Number.isFinite(Number(raw)) ? Math.round(Number(raw)) : null;

/**
 * Sao's feedback on one learner turn: score, corrections (said → better, why) and pronunciation
 * tips, each with Save. Folded, it is a one-line pill that opens it.
 */
export default function FeedbackCard({ feedback, defaultOpen = false }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(defaultOpen);
  const corrections = feedback.corrections || [];
  const tips = feedback.tips || [];
  const score = toScore(feedback.score);
  const clean = corrections.length === 0 && tips.length === 0;

  const summary = [
    corrections.length > 0 && t('feedback.fixes', { count: corrections.length }),
    tips.length > 0 && t('feedback.tips', { count: tips.length }),
    clean && t('feedback.nice'),
  ]
    .filter(Boolean)
    .join(' · ');

  if (!open) {
    return (
      <button type="button" className="fb-pill press" aria-expanded="false" onClick={() => setOpen(true)}>
        <Icon name="sparkle" size="sm" />
        <span>{summary}</span>
        <ScorePill score={score} />
        <Icon name="down" size="sm" />
        <span className="sr-only">{t('feedback.show')}</span>
      </button>
    );
  }

  return (
    <div className="fb-card panel">
      <button type="button" className="fb-head" aria-expanded="true" onClick={() => setOpen(false)}>
        <Icon name="sparkle" size="sm" />
        {t('feedback.title')}
        <ScorePill score={score} label={t('feedback.score', { score })} />
        <span className="sr-only">{t('feedback.hide')}</span>
      </button>

      {corrections.map((c, i) => (
        <div key={`c${i}`} className="fix">
          <div className="fix-line">
            <s>{c.said}</s>
            <Icon name="arrow" size="sm" />
            <span className="fix-ok">{c.better}</span>
            <span className="fix-tools">
              <ListenButton text={c.better} />
              <SaveButton kind="fix" text={c.better} prompt={c.said} note={c.why} />
            </span>
          </div>
          {c.why && <p className="fix-why">{c.why}</p>}
        </div>
      ))}

      {tips.map((tip, i) => (
        <div key={`t${i}`} className="fix tip">
          <div className="fix-line">
            <b>{tip.word}</b>
            <span className="fix-tools">
              <ListenButton text={tip.word} />
              <SaveButton kind="word" text={tip.word} prompt={tip.tip} />
            </span>
          </div>
          <p className="fix-why">{tip.tip}</p>
        </div>
      ))}

      {clean && <p className="fix-why">{t('feedback.cleanBody')}</p>}
    </div>
  );
}
