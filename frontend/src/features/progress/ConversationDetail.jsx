import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import LoadError from '../../components/ui/LoadError';
import { sessionTopicName } from '../../i18n/content';
import { dateText } from '../../i18n/format';
import { getSession } from '../../lib/api';
import ConversationReview from '../talk/ConversationReview';
import MessageBubble from '../talk/MessageBubble';

/** One saved conversation: its messages with Sao's feedback, its review, and "Continue". */
export default function ConversationDetail({ id, lang, onBack, onContinue }) {
  const { t, i18n } = useTranslation();
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setError('');
    getSession(id)
      .then((d) => !cancelled && setDetail(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  const turns = detail ? detail.messages.filter((m) => m.role === 'user').length : 0;

  return (
    <div className="page detail" data-stagger>
      <div className="toolbar">
        <Button variant="ghost" icon="left" onClick={onBack}>
          {t('progress.allConversations')}
        </Button>
        {detail && (
          <Button
            className="push-end"
            icon="chat"
            onClick={() => onContinue(detail.id, detail.topic_id, detail.scenario?.id)}
          >
            {t('progress.continue')}
          </Button>
        )}
      </div>

      {error && (
        <LoadError
          what={t('progress.conversationWhat')}
          message={error}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      )}
      {!detail && !error && <p className="muted">{t('common.loading')}</p>}

      {detail && (
        <>
          <header>
            <h1 className="h1 h1-sm">
              {detail.title || t('progress.untitled')}
              <em>{sessionTopicName(t, detail)}</em>
            </h1>
            <p className="muted">
              {dateText(i18n.language, detail.created_at)} · {t('progress.turns', { count: turns })}
            </p>
          </header>

          {turns > 0 && (
            <section className="detail-review">
              <Button
                variant="ghost"
                icon="sparkle"
                aria-expanded={showReview}
                onClick={() => setShowReview((v) => !v)}
              >
                {showReview ? t('progress.hideReview') : t('progress.showReview')}
              </Button>
              {showReview && (
                <div className="panel detail-review-box">
                  <ConversationReview sessionId={detail.id} lang={lang} />
                </div>
              )}
            </section>
          )}

          <div className="transcript">
            {detail.messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
