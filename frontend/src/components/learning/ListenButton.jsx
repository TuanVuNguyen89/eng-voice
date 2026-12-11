import { useTranslation } from 'react-i18next';
import { speak } from '../../lib/speech';
import { useVoice } from '../../state/voice';
import Icon from '../ui/Icon';

/** A small speaker button that says `text` in the learner's chosen voice. */
export default function ListenButton({ text, className = '' }) {
  const { t } = useTranslation();
  const voice = useVoice();
  const label = t('common.listenTo', { text });
  return (
    <button
      type="button"
      className={`icon-btn press ${className}`.trim()}
      aria-label={label}
      title={label}
      onClick={() => speak(text, voice)}
    >
      <Icon name="volume" size="sm" />
    </button>
  );
}
