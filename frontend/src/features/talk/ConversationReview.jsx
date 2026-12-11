import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Mascot from '../../components/brand/Mascot';
import ListenButton from '../../components/learning/ListenButton';
import SaveButton from '../../components/learning/SaveButton';
import Icon from '../../components/ui/Icon';
import LoadError from '../../components/ui/LoadError';
import Stat from '../../components/ui/Stat';
import { getReview } from '../../lib/api';

/**
 * Sao's review of one conversation: a note, the numbers, what went well, what to fix, sounds and
 * phrases to practise, and a next step. Loads GET /api/sessions/{id}/review when shown.
 * lang: 'en' | 'vi', the language of the note and the advice.
 */
export default function ConversationReview({ sessionId, lang }) {
  const { t } = useTranslation();
  const [review, setReview] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0); // bumped by "Try again"

  useEffect(() => {
    let cancelled = false;
    setReview(null);
    setError('');
    getReview(sessionId, lang)
      .then((r) => !cancelled && setReview(r))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [sessionId, lang, attempt]);

  if (error) {
    return <LoadError what={t('review.what')} message={error} onRetry={() => setAttempt((n) => n + 1)} />;
  }
  if (!review) {
    return (
      <div className="review-note" aria-live="polite">
        <Mascot mood="thinking" size={40} decorative />
        <p className="muted">{t('review.reading')}</p>
      </div>
    );
  }

  return (
    <div className="review" aria-live="polite">
      <div className="review-note panel">
        <Mascot mood="happy" size={40} decorative />
        <p lang={review.overall ? review.lang : undefined}>{review.overall || t('review.fallback')}</p>
      </div>

      <div className="stats stats-3">
        <Stat value={review.turns} label={t('review.sentences', { count: review.turns })} />
        <Stat value={review.words} label={t('review.words', { count: review.words })} />
        <Stat value={review.avg_score ?? '—'} label={t('review.avgScore')} />
      </div>

      {review.strengths.length > 0 && (
        <Part title={t('review.wentWell')}>
          {review.strengths.map((s, i) => (
            <li key={i} className="review-good">
              <Icon name="check" size="sm" />
              {s}
            </li>
          ))}
        </Part>
      )}

      {review.corrections.length > 0 && (
        <Part title={t('review.fixThese')}>
          {review.corrections.map((c, i) => (
            <li key={i} className="fix">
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
            </li>
          ))}
        </Part>
      )}

      {review.tips.length > 0 && (
        <Part title={t('review.sounds')}>
          {review.tips.map((tip, i) => (
            <li key={i} className="fix tip">
              <div className="fix-line">
                <b>{tip.word}</b>
                <span className="fix-tools">
                  <ListenButton text={tip.word} />
                  <SaveButton kind="word" text={tip.word} prompt={tip.tip} />
                </span>
              </div>
              <p className="fix-why">{tip.tip}</p>
            </li>
          ))}
        </Part>
      )}

      {review.phrases.length > 0 && (
        <Part title={t('review.phrases')}>
          {review.phrases.map((p, i) => (
            <li key={i} className="fix phrase">
              <div className="fix-line">
                <b>{p.phrase}</b>
                <span className="fix-tools">
                  <ListenButton text={p.phrase} />
                  <SaveButton kind="phrase" text={p.phrase} prompt={p.meaning} />
                </span>
              </div>
              {p.meaning && (
                <p className="fix-why" lang={review.lang}>
                  {p.meaning}
                </p>
              )}
            </li>
          ))}
        </Part>
      )}

      {review.next_step && (
        <div className="review-next">
          <Icon name="flag" size="sm" />
          <p>
            <b>{t('review.nextStep')}</b> <span lang={review.lang}>{review.next_step}</span>
          </p>
        </div>
      )}
    </div>
  );
}

function Part({ title, children }) {
  return (
    <section className="review-part">
      <h3 className="section-title">{title}</h3>
      <ul>{children}</ul>
    </section>
  );
}
