import { useTranslation } from 'react-i18next';
import { speak } from '../../lib/speech';
import { useVoice } from '../../state/voice';

/**
 * A sentence after a reading, word by word: words Sao heard stay as they are, missed words turn
 * red with a wavy underline and say themselves when tapped. `words` comes from compareWords().
 */
export default function ScoredSentence({ words, className = '' }) {
  const { t } = useTranslation();
  const voice = useVoice();
  return (
    <p className={`scored ${className}`.trim()}>
      {words.map((x, i) => (
        <span key={i}>
          {x.ok ? (
            (x.text ?? x.w)
          ) : (
            <button
              type="button"
              className="miss"
              title={t('common.listenTo', { text: x.w })}
              onClick={() => speak(x.w, voice)}
            >
              {x.text ?? x.w}
              <span className="sr-only">, {t('common.missed')}</span>
            </button>
          )}
          {(x.space ?? true) ? ' ' : ''}
        </span>
      ))}
    </p>
  );
}
