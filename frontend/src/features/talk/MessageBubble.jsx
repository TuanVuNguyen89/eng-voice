import { useTranslation } from 'react-i18next';
import Mascot from '../../components/brand/Mascot';
import AudioClip from '../../components/learning/AudioClip';
import FeedbackCard from '../../components/learning/FeedbackCard';
import ListenButton from '../../components/learning/ListenButton';
import { markMistakes } from '@shared/markMistakes';

/**
 * One message in a conversation. Sao's are white with its face on the left; the learner's are
 * black on the right, with the corrected phrases underlined and Sao's feedback below.
 * openFeedback: show the feedback open (only the newest one is).
 */
export default function MessageBubble({ message, openFeedback = false }) {
  const { t } = useTranslation();
  const { role, text, feedback, audio_url: audioUrl, pending, failed } = message;

  if (role === 'assistant') {
    return (
      <div className="msg ai">
        <span className="msg-who">
          <Mascot size={26} decorative />
        </span>
        <div className="msg-bub">
          <span className="sr-only">{t('talk.saoSays')} </span>
          {text}
          <ListenButton text={text} className="msg-replay" />
        </div>
      </div>
    );
  }

  return (
    <div className={`msg me ${failed ? 'failed' : ''}`}>
      <div className="msg-bub">
        <span className="sr-only">{t('talk.youSaid')} </span>
        {markMistakes(text, feedback?.corrections).map((p, i) =>
          p.bad ? (
            <span key={i} className="said-wrong">
              {p.text}
            </span>
          ) : (
            p.text
          ),
        )}
      </div>
      {(pending || failed || audioUrl) && (
        <div className="msg-meta">
          {pending && <small className="muted">{t('talk.sending')}</small>}
          {failed && <small className="err-text">{t('talk.notSaved')}</small>}
          {audioUrl && <AudioClip url={audioUrl} />}
        </div>
      )}
      {feedback && <FeedbackCard feedback={feedback} defaultOpen={openFeedback} />}
    </div>
  );
}
