import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/ui/Icon';

const WAVE = [6, 12, 18, 22, 14, 8, 20, 22, 12, 7, 11, 18, 10, 6]; // bar heights in px

/**
 * The controls under a conversation: a glass pill with Type · the big mic · Stop/Finish, a voice
 * wave while listening, and one line of status (or the typing box). meterRef gets the CSS
 * variable --level (0-1) from the microphone, which the wave and the mic ring follow.
 * While typing, the status line shows only what matters: an error, a blocked microphone, or news
 * (statusIsNews, e.g. the microphone works again).
 */
export default function MicDock({
  phase,
  status,
  statusIsError,
  micBlocked = false,
  statusIsNews = false,
  typeAsk = 0,
  meterRef,
  canFinish,
  onMic,
  onStop,
  onFinish,
  onType,
}) {
  const { t } = useTranslation();
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  // A blocked microphone, or "Type instead", opens the typing box.
  useEffect(() => {
    if (micBlocked || typeAsk > 0) setTyping(true);
  }, [micBlocked, typeAsk]);
  const busy = phase === 'thinking' || phase === 'transcribing';
  const active = phase === 'listening' || phase === 'speaking' || phase === 'transcribing';
  const micLabel = micBlocked
    ? t('talk.mic.blocked')
    : { listening: t('talk.mic.send'), speaking: t('talk.mic.cutIn') }[phase] || t('talk.mic.start');

  function submit(e) {
    e.preventDefault();
    if (!typed.trim() || phase === 'thinking') return;
    onType(typed);
    setTyped('');
  }

  return (
    <div className="dock" ref={meterRef}>
      <div className={`wave ${phase === 'listening' ? 'on' : ''}`} aria-hidden="true">
        {WAVE.map((h, i) => (
          <i key={i} style={{ '--h': `${h}px`, animationDelay: `${(i % 5) * -0.13}s` }} />
        ))}
      </div>

      <div className="dock-pill">
        <button
          type="button"
          className={`dock-btn press ${typing ? 'on' : ''}`}
          aria-pressed={typing}
          onClick={() => setTyping((v) => !v)}
        >
          <Icon name="keyboard" />
          <span className="dock-label">{t('talk.type')}</span>
        </button>
        <button
          type="button"
          className={`mic press ${phase === 'listening' ? 'live' : ''} ${phase} ${micBlocked ? 'blocked' : ''}`}
          onClick={onMic}
          aria-haspopup={micBlocked ? 'dialog' : undefined}
          disabled={busy}
          aria-label={micLabel}
          title={micLabel}
        >
          {busy ? (
            <span className="spinner" />
          ) : (
            <Icon name={micBlocked ? 'micOff' : phase === 'listening' ? 'send' : 'mic'} size="lg" />
          )}
        </button>
        {active ? (
          <button type="button" className="dock-btn press" onClick={onStop}>
            <Icon name="stop" />
            <span className="dock-label">{t('talk.stop')}</span>
          </button>
        ) : (
          <button
            type="button"
            className="dock-btn press"
            onClick={onFinish}
            disabled={!canFinish}
            aria-haspopup="dialog"
            title={canFinish ? undefined : t('talk.finishHint')}
          >
            <Icon name="check" />
            <span className="dock-label">{t('talk.finish')}</span>
          </button>
        )}
      </div>

      {typing && (
        <form className="composer" onSubmit={submit}>
          <input
            className="input"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={t('talk.typePlaceholder')}
            aria-label={t('talk.typeLabel')}
            disabled={phase === 'thinking'}
            // eslint-disable-next-line jsx-a11y/no-autofocus -- the learner just asked to type
            autoFocus
          />
          <button
            type="submit"
            className="btn btn-primary press"
            disabled={!typed.trim() || phase === 'thinking'}
          >
            <Icon name="send" />
            <span className="sr-only">{t('talk.send')}</span>
          </button>
        </form>
      )}
      {(!typing || statusIsError || micBlocked || statusIsNews) && (
        <p className={`dock-status ${statusIsError ? 'error' : ''}`} aria-live="polite">
          {status}
        </p>
      )}
    </div>
  );
}
