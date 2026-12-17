import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { micBrowser } from '@shared/micHelp';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import Modal from '../ui/Modal';
import './mic-help.css';

/**
 * How to turn the microphone back on, in steps for the learner's browser, with Try again (asks
 * again) and, where typing works, Type instead. It closes by itself once the microphone is allowed.
 * mic: from useMicPermission(). onType: switch to typing (left out where there is no typing).
 */
export default function MicHelp({ open, mic, onClose, onType }) {
  const { t } = useTranslation();
  const [check, setCheck] = useState('idle'); // idle | trying | still

  useEffect(() => {
    if (open) setCheck('idle');
  }, [open]);
  useEffect(() => {
    if (open && mic.state === 'granted') onClose();
  }, [open, mic.state]); // eslint-disable-line react-hooks/exhaustive-deps

  async function tryAgain() {
    setCheck('trying');
    if (await mic.retry()) onClose();
    else setCheck('still');
  }

  return (
    <Modal open={open} onClose={onClose} title={t('micHelp.title')}>
      <div className="mic-help">
        <span className="mic-help-icon" aria-hidden="true">
          <Icon name="micOff" size="lg" />
        </span>
        <p>{t('micHelp.why')}</p>
        <MicSteps />
        {mic.state !== 'unknown' && <p className="mic-help-note">{t('micHelp.auto')}</p>}
        {onType && <p className="mic-help-note">{t('micHelp.typeNote')}</p>}
        {check === 'still' && (
          <p className="notice" role="alert">
            {t('micHelp.still')}
          </p>
        )}
      </div>
      <div className="modal-actions">
        {onType && (
          <Button
            variant="ghost"
            icon="keyboard"
            onClick={() => {
              onClose();
              onType();
            }}
          >
            {t('micHelp.type')}
          </Button>
        )}
        <Button icon="refresh" onClick={tryAgain} disabled={check === 'trying'}>
          {check === 'trying' ? t('micHelp.trying') : t('micHelp.retry')}
        </Button>
      </div>
    </Modal>
  );
}

/** The three steps for the learner's browser (Edge shows the same as Chrome). */
function MicSteps() {
  const { t } = useTranslation();
  const browser = micBrowser(navigator.userAgent);
  const steps = browser === 'edge' ? 'chrome' : browser;
  return (
    <ol className="mic-help-steps">
      {[1, 2, 3].map((n) => (
        <li key={n}>{t(`micHelp.${steps}.s${n}`)}</li>
      ))}
    </ol>
  );
}

/**
 * "How to turn on the microphone", which opens the steps in place: for Practice, the welcome and
 * the level test (the last two are dialogs already, so no second dialog on top).
 */
export function MicHelpSteps() {
  const { t } = useTranslation();
  return (
    <details className="mic-help-more">
      <summary className="mic-help-link">
        <Icon name="micOff" size="sm" />
        {t('micHelp.link')}
      </summary>
      <MicSteps />
      <p className="mic-help-note">{t('micHelp.afterSteps')}</p>
    </details>
  );
}
