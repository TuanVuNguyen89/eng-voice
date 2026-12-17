import { useTranslation } from 'react-i18next';
import ScorePill from '../../components/ui/ScorePill';
import { MicHelpSteps } from '../../components/voice/MicHelp';
import { isMicBlockedError } from '../../hooks/useMicPermission';
import { voiceErrorText } from '../../i18n';

/**
 * The line under a sentence after reading it: the score and one sentence about it, or the error
 * (with the steps to turn the microphone on when the browser blocks it).
 * note: an extra sentence (e.g. "You sounded like ship").
 */
export default function Verdict({ result, error, note }) {
  const { t } = useTranslation();
  if (error) {
    return (
      <>
        <p className="verdict error" role="alert">
          {voiceErrorText(t, error)}
        </p>
        {isMicBlockedError(error) && <MicHelpSteps />}
      </>
    );
  }
  if (!result) return null;
  const perfect = result.score === 100;
  return (
    <div className="verdict" aria-live="polite">
      <ScorePill score={result.score}>{result.score}%</ScorePill>
      <p>
        <b>{perfect ? t('practice.perfect') : t('practice.almost')}</b>{' '}
        {perfect ? t('practice.perfectBody') : t('practice.almostBody')}
        {note && <> {note}</>}
      </p>
      <p className="heard">{t('practice.heard', { said: result.heard })}</p>
    </div>
  );
}
