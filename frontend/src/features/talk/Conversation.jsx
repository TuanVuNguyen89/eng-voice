import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import MicHelp from '../../components/voice/MicHelp';
import { isMicBlockedError, useMicPermission } from '../../hooks/useMicPermission';
import Scene from '../../components/brand/Scene';
import TopicLabel from '../../components/learning/TopicLabel';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Modal from '../../components/ui/Modal';
import { voiceErrorText } from '../../i18n';
import { localRoleplay } from '../../i18n/content';
import { speak } from '../../lib/speech';
import { useVoice } from '../../state/voice';
import ConversationReview from './ConversationReview';
import MessageBubble from './MessageBubble';
import MicDock from './MicDock';
import MissionBar from './MissionBar';
import { useVoiceTurns } from './useVoiceTurns';

const BADGE = {
  idle: ['talk.badge.ready', 'ready'],
  listening: ['talk.badge.listening', 'on'],
  transcribing: ['talk.badge.thinking', 'busy'],
  thinking: ['talk.badge.thinking', 'busy'],
  speaking: ['talk.badge.speaking', 'on'],
};

/**
 * An open conversation with Sao, on the meadow: the title, the messages with Sao's feedback,
 * and the mic dock. subject: the topic or role-play being talked about (name, icon, words).
 */
export default function Conversation({
  session,
  subject,
  isRolePlay,
  autoListen,
  voiceInput,
  lang,
  aiEnabled,
  onSpoke,
  onTurn,
  onRestart,
  onFinish,
  onPickTopic,
}) {
  const { t } = useTranslation();
  const voice = useVoice();
  const mic = useMicPermission();
  const turns = useVoiceTurns({
    sessionId: session.id,
    fresh: session.fresh,
    voice,
    autoListen: autoListen && !mic.blocked, // no point listening on its own while the mic is blocked
    voiceInput,
    lang,
  });
  const { messages, phase, live, error } = turns;
  const scenario = useMemo(() => localRoleplay(t, turns.scenario), [t, turns.scenario]);
  const [reviewing, setReviewing] = useState(false);
  const [micHelp, setMicHelp] = useState(false);
  const [typeAsk, setTypeAsk] = useState(0); // counts "Type instead" presses, which open the typing box
  // The browser said no to the microphone: remember it, and show how to turn it on.
  const blockedError = isMicBlockedError(error);
  useEffect(() => {
    if (!blockedError) return;
    mic.markBlocked();
    setMicHelp(true);
  }, [blockedError]); // eslint-disable-line react-hooks/exhaustive-deps
  const threadRef = useRef(null);

  const spoken = messages.filter((m) => m.role === 'user' && !m.failed).length;
  useEffect(() => onSpoke(spoken > 0), [spoken > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  // Each saved sentence moves today's count and the streak (top bar, start screen). A sentence
  // is saved once Sao answers it, so count Sao's replies rather than the learner's lines.
  const replies = messages.filter((m) => m.role === 'assistant').length;
  useEffect(() => {
    if (spoken > 0) onTurn?.();
  }, [replies]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, live, phase]);

  function openReview() {
    turns.stop();
    setReviewing(true);
  }

  // Only the newest feedback opens by itself; older ones fold into a one-line pill.
  const latestFeedbackId = [...messages].reverse().find((m) => m.role === 'user' && m.feedback)?.id;
  // Screen readers hear Sao's newest reply once, not every partial transcript.
  const lastReply = [...messages].reverse().find((m) => m.role === 'assistant');
  const [badgeKey, dot] = BADGE[phase];
  // A 'not-allowed' error is old news once the microphone is allowed again.
  const shownError = blockedError && !mic.blocked ? null : error;
  let status;
  if (mic.blocked) status = t('talk.status.blocked');
  else if (shownError) status = shownError.unsaved ? t('talk.unsaved') : voiceErrorText(t, shownError);
  else if (mic.allowedAgain && (phase === 'idle' || phase === 'speaking')) status = t('micHelp.on');
  else status = t(`talk.status.${phase}`);

  function pressMic() {
    if (mic.blocked) {
      setMicHelp(true);
      return;
    }
    mic.dismissAllowed();
    turns.pressMic();
  }

  return (
    <>
      <Scene
        height="tall"
        className="scene-talk"
        sao={{ x: 5, y: 10, size: 90 }}
        mood={phase === 'transcribing' ? 'thinking' : phase}
      />
      <div className="talk">
        <header className={`talk-head ${spoken > 0 ? 'spoke' : ''}`}>
          <Badge withSao live={dot}>
            {t(badgeKey)}
          </Badge>
          <h1>
            {subject?.name}
            {spoken > 0 && <span> · {t('talk.sentences', { count: spoken })}</span>}
          </h1>
          {scenario && (
            <p className="talk-roles">
              {t('talk.roles', { sao: scenario.sao_role, you: scenario.learner_role })}
            </p>
          )}
          <div className="small-links">
            {subject && (
              <button type="button" className="small-link press" onClick={onPickTopic} aria-haspopup="dialog">
                <TopicLabel topic={{ ...subject, name: t('talk.switchTopic') }} scenario={isRolePlay} />
                <Icon name="down" size="sm" />
              </button>
            )}
            <button type="button" className="small-link press" onClick={onRestart}>
              <Icon name="refresh" size="sm" />
              {t('talk.newConversation')}
            </button>
          </div>
          {subject?.words?.length > 0 && (
            <div className="words-row">
              <span className="muted">{t('talk.tryWords')}</span>
              {subject.words.slice(0, 6).map((w) => (
                <button key={w} type="button" className="word-chip press" onClick={() => speak(w, voice)}>
                  {w}
                  <span className="sr-only">, {t('common.listen')}</span>
                </button>
              ))}
            </div>
          )}
          {scenario && (
            <MissionBar scenario={scenario} aiEnabled={aiEnabled} onReview={spoken ? openReview : null} />
          )}
        </header>

        <div className="thread" ref={threadRef}>
          {messages.map((m) => (
            <MessageBubble key={m.id} message={m} openFeedback={m.id === latestFeedbackId} />
          ))}
          {phase === 'listening' && live && (
            <div className="msg me live">
              <div className="msg-bub">
                {live}
                <span className="caret" aria-hidden="true" />
              </div>
            </div>
          )}
          {phase === 'thinking' && (
            <div className="msg ai typing" aria-hidden="true">
              <span className="msg-who" />
              <div className="msg-bub">
                <i />
                <i />
                <i />
              </div>
            </div>
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          {lastReply ? `${t('talk.saoSays')} ${lastReply.text}` : ''}
        </p>

        <MicDock
          phase={phase}
          status={status}
          statusIsError={Boolean(shownError) && !mic.blocked}
          micBlocked={mic.blocked}
          statusIsNews={mic.allowedAgain && (phase === 'idle' || phase === 'speaking')}
          typeAsk={typeAsk}
          meterRef={turns.meterRef}
          canFinish={spoken > 0}
          onMic={pressMic}
          onStop={turns.stop}
          onFinish={openReview}
          onType={turns.sendTyped}
        />
      </div>

      <MicHelp
        open={micHelp}
        mic={mic}
        onClose={() => setMicHelp(false)}
        onType={() => setTypeAsk((n) => n + 1)}
      />
      <Modal open={reviewing} onClose={() => setReviewing(false)} title={t('review.title')} size="lg">
        <ConversationReview sessionId={session.id} lang={lang} />
        <div className="modal-actions modal-actions-sticky">
          <Button variant="ghost" onClick={() => setReviewing(false)}>
            {t('talk.keepTalking')}
          </Button>
          <Button variant="ghost" icon="refresh" onClick={() => onFinish({ again: true })}>
            {t('talk.newConversation')}
          </Button>
          <Button onClick={() => onFinish()}>{t('review.done')}</Button>
        </div>
      </Modal>
    </>
  );
}
