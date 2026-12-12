import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Segmented from '../../components/ui/Segmented';
import { sendFeedback } from '../../lib/api';

const KINDS = ['bug', 'idea', 'other'];

/** Settings → Send feedback: a bug, an idea or anything else, straight to the team. */
export default function FeedbackDialog({ open, onClose }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState('bug');
  const [message, setMessage] = useState('');
  const [state, setState] = useState({ busy: false, sent: false, error: '' });
  const boxRef = useRef(null);

  useEffect(() => {
    if (open) {
      setMessage('');
      setState({ busy: false, sent: false, error: '' });
    }
  }, [open]);

  async function send(e) {
    e.preventDefault();
    if (!message.trim() || state.busy) return;
    setState({ busy: true, sent: false, error: '' });
    try {
      await sendFeedback(
        kind,
        message.trim(),
        `web ${navigator.userAgent.match(/(Chrome|Firefox|Safari|Edg)\/[\d.]+/)?.[0] || ''}`.trim(),
      );
      setState({ busy: false, sent: true, error: '' });
    } catch (err) {
      setState({ busy: false, sent: false, error: err.limit ? err.message : t('sendFeedback.failed') });
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={t('sendFeedback.title')} initialFocus={boxRef}>
      {state.sent ? (
        <>
          <p>{t('sendFeedback.thanks')}</p>
          <div className="modal-actions">
            <Button onClick={onClose}>{t('sendFeedback.close')}</Button>
          </div>
        </>
      ) : (
        <form className="feedback-form" onSubmit={send}>
          <p className="muted">{t('sendFeedback.intro')}</p>
          <Segmented
            label={t('sendFeedback.kind')}
            value={kind}
            onChange={setKind}
            options={KINDS.map((k) => ({ value: k, label: t(`sendFeedback.kinds.${k}`) }))}
          />
          <label className="feedback-field">
            <span className="sr-only">{t('sendFeedback.message')}</span>
            <textarea
              ref={boxRef}
              className="input"
              rows={5}
              maxLength={2000}
              value={message}
              placeholder={t(`sendFeedback.placeholder.${kind}`)}
              onChange={(e) => setMessage(e.target.value)}
              aria-label={t('sendFeedback.message')}
            />
          </label>
          {state.error && (
            <p className="notice" role="alert">
              {state.error}
            </p>
          )}
          <div className="modal-actions">
            <Button variant="ghost" type="button" onClick={onClose}>
              {t('sendFeedback.cancel')}
            </Button>
            <Button type="submit" icon="send" disabled={!message.trim() || state.busy}>
              {state.busy ? t('sendFeedback.sending') : t('sendFeedback.send')}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
