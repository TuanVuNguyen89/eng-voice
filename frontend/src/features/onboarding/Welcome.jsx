import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Mascot from '../../components/brand/Mascot';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Modal from '../../components/ui/Modal';
import { voiceErrorText } from '../../i18n';
import { listenOnceWith } from '../../lib/speech';
import { MicHelpSteps } from '../../components/voice/MicHelp';
import { isMicBlockedError } from '../../hooks/useMicPermission';
import './welcome.css';

const STEPS = ['explain', 'mic', 'level'];
const SAMPLE = 'Hello Sao, nice to meet you!';

/**
 * The first visit: three short steps before the first conversation. Which language Sao explains
 * in, a microphone check (so a blocked mic shows up here, not mid-conversation), and the level
 * test or straight to talking. Every step can be skipped; onDone(next) closes it for good.
 * next: 'test' | 'talk' | null (closed or skipped).
 */
export default function Welcome({ open, username, explainLang, voiceInput, onExplainLang, onDone }) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [mic, setMic] = useState({ state: 'idle' }); // idle | listening | heard | failed
  const name = STEPS[step];

  async function tryMic() {
    setMic({ state: 'listening' });
    try {
      const text = await listenOnceWith(voiceInput);
      setMic({ state: 'heard', text });
    } catch (e) {
      setMic({ state: 'failed', error: voiceErrorText(t, e), blocked: isMicBlockedError(e) });
    }
  }

  let body;
  if (name === 'explain') {
    body = (
      <>
        <p className="muted">{t('welcome.explainBody')}</p>
        <div className="welcome-choices" role="group" aria-label={t('welcome.explainTitle')}>
          {[
            ['vi', 'Tiếng Việt', t('welcome.explainVi')],
            ['en', 'English', t('welcome.explainEn')],
          ].map(([value, label, hint]) => (
            <button
              key={value}
              type="button"
              lang={value}
              className={`welcome-choice press ${explainLang === value ? 'on' : ''}`}
              aria-pressed={explainLang === value}
              onClick={() => onExplainLang(value)}
            >
              <b>{label}</b>
              <span>{hint}</span>
            </button>
          ))}
        </div>
      </>
    );
  } else if (name === 'mic') {
    body = !voiceInput ? (
      <p className="notice notice-info">{t('welcome.noVoice')}</p>
    ) : (
      <>
        <p className="muted">{t('welcome.micBody')}</p>
        <p className="welcome-sample" lang="en">
          “{SAMPLE}”
        </p>
        <div className="welcome-mic">
          <Button
            size="lg"
            icon="mic"
            onClick={tryMic}
            disabled={mic.state === 'listening'}
            variant={mic.state === 'heard' ? 'ghost' : 'primary'}
          >
            {mic.state === 'listening'
              ? t('welcome.listening')
              : mic.state === 'idle'
                ? t('welcome.micTry')
                : t('welcome.micAgain')}
          </Button>
        </div>
        <div aria-live="polite">
          {mic.state === 'heard' && (
            <p className="welcome-ok">
              <Icon name="check" />
              <span>
                {t('welcome.heard')} <q lang="en">{mic.text}</q>
              </span>
            </p>
          )}
          {mic.state === 'failed' && (
            <>
              <p className="notice" role="alert">
                {mic.error}
              </p>
              {mic.blocked && <MicHelpSteps />}
              <p className="muted welcome-calm">{t('welcome.typeLater')}</p>
            </>
          )}
        </div>
      </>
    );
  } else {
    body = (
      <>
        <p className="muted">{t('welcome.levelBody')}</p>
        <div className="welcome-choices">
          <button type="button" className="welcome-choice press" onClick={() => onDone('test')}>
            <b>
              <Icon name="target" size="sm" /> {t('welcome.levelTest')}
            </b>
            <span>{t('welcome.levelTestHint')}</span>
          </button>
          <button type="button" className="welcome-choice press" onClick={() => onDone('talk')}>
            <b>
              <Icon name="chat" size="sm" /> {t('welcome.levelTalk')}
            </b>
            <span>{t('welcome.levelTalkHint')}</span>
          </button>
        </div>
      </>
    );
  }

  const titles = {
    explain: t('welcome.explainTitle'),
    mic: t('welcome.micTitle'),
    level: t('welcome.levelTitle'),
  };

  return (
    <Modal open={open} onClose={() => onDone(null)} title={t('welcome.title', { name: username })}>
      <div className="welcome">
        <div className="welcome-head">
          <Mascot size={56} decorative />
          <div>
            <p className="welcome-step">{t('welcome.stepOf', { n: step + 1, total: STEPS.length })}</p>
            <h3>{titles[name]}</h3>
          </div>
        </div>
        <ol className="welcome-dots" aria-hidden="true">
          {STEPS.map((s, i) => (
            <li key={s} className={i <= step ? 'on' : ''} />
          ))}
        </ol>
        {body}
        <div className="modal-actions">
          {step > 0 && (
            <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>
              {t('welcome.back')}
            </Button>
          )}
          {name !== 'level' && (
            <Button
              onClick={() => setStep((s) => s + 1)}
              disabled={name === 'mic' && mic.state === 'listening'}
            >
              {name === 'mic' && voiceInput && mic.state !== 'heard'
                ? t('welcome.skipMic')
                : t('welcome.next')}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
