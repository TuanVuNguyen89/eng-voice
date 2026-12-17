import { useTranslation } from 'react-i18next';
import Conversation from './Conversation';
import TalkHome from './TalkHome';
import './talk.css';

/**
 * The Talk screen: the start screen until a conversation is open, then the conversation.
 * conversation: from useConversation(). topic: the chosen topic for the next conversation;
 * chatTopic / chatScenario: what the open conversation is about.
 */
export default function TalkPage({
  username,
  conversation,
  topic,
  chatTopic,
  chatScenario,
  todayTurns,
  dailyGoal,
  dueCount,
  autoListen,
  voiceInput,
  lang,
  aiEnabled,
  loadError,
  onStart,
  onPickTopic,
  onReview,
  onTurn,
  onContinue,
}) {
  const { t } = useTranslation();
  const { session } = conversation;
  const error =
    (loadError && t('talk.topicsFailed', { error: loadError })) ||
    (conversation.error && t('talk.startFailed', { error: conversation.error }));

  if (!session) {
    return (
      <TalkHome
        username={username}
        topic={topic}
        todayTurns={todayTurns}
        dailyGoal={dailyGoal}
        dueCount={dueCount}
        error={error}
        onStart={onStart}
        onPickTopic={onPickTopic}
        onReview={onReview}
        onContinue={onContinue}
      />
    );
  }

  return (
    <Conversation
      key={session.id}
      session={session}
      subject={chatScenario || chatTopic}
      isRolePlay={Boolean(chatScenario)}
      autoListen={autoListen}
      voiceInput={voiceInput}
      lang={lang}
      aiEnabled={aiEnabled}
      onSpoke={conversation.setSpoke}
      onTurn={onTurn}
      onRestart={conversation.restart}
      onFinish={conversation.finish}
      onPickTopic={onPickTopic}
    />
  );
}
