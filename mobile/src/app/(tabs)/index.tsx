// Talk: the start screen until a conversation is open, then the conversation with Sao.
import { dueItems } from '@shared/vocab';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Conversation from '@/components/talk/Conversation';
import TalkHome from '@/components/talk/TalkHome';
import { useAuth } from '@/state/auth';
import { useProgress } from '@/state/progress';
import { useVocab } from '@/state/vocab';
import { useWorkspace } from '@/state/workspace';
import { useTheme } from '@/lib/theme';

export default function TalkTab() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { username } = useAuth();
  const progress = useProgress();
  const vocab = useVocab();
  const dueCount = vocab?.items ? dueItems(vocab.items, vocab.now).length : 0;
  const {
    topic,
    topicsError,
    config,
    chat,
    chatError,
    chatTopic,
    chatScenario,
    newChat,
    restartChat,
    leaveChat,
    setChatHasTurns,
  } = useWorkspace();
  const [starting, setStarting] = useState(false);

  const pickTopic = () => router.push({ pathname: '/topics', params: { for: 'chat' } });

  async function start() {
    if (!topic || starting) return;
    setStarting(true);
    await newChat(topic.id);
    setStarting(false);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {chat.sessionId ? (
        <Conversation
          key={chat.sessionId}
          sessionId={chat.sessionId}
          fresh={chat.fresh}
          subject={chatScenario || chatTopic}
          isRolePlay={!!chatScenario}
          aiEnabled={!!config?.ai_enabled}
          onSpoke={setChatHasTurns}
          onRestart={restartChat}
          onLeave={leaveChat}
          onPickTopic={pickTopic}
        />
      ) : (
        <TalkHome
          username={username ?? ''}
          topic={topic}
          todayTurns={progress.data?.today_turns}
          dueCount={dueCount}
          error={(topicsError && t('talk.topicsFailed', { error: topicsError })) || chatError}
          busy={starting}
          onStart={start}
          onPickTopic={pickTopic}
          onReview={() => router.navigate('/notebook')}
        />
      )}
    </View>
  );
}
