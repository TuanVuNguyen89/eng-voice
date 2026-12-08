// Chat: talk with Sao about the chosen topic.
import { View } from 'react-native';
import ChatSession from '@/components/ChatSession';
import LoadError from '@/components/LoadError';
import TopicBar from '@/components/TopicBar';
import WordChips from '@/components/WordChips';
import { Body, Button, ErrorText } from '@/components/ui';
import { useWorkspace } from '@/state/workspace';
import { useTheme } from '@/theme';

export default function ChatTab() {
  const { colors } = useTheme();
  const { topics, topicsError, reloadTopics, chat, chatError, chatTopic, newChat, setChatHasTurns } =
    useWorkspace();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.paper,
        paddingHorizontal: 14,
        paddingTop: 10,
        paddingBottom: 8,
      }}
    >
      {!!topicsError && <LoadError what="topics" message={topicsError} onRetry={reloadTopics} />}
      {!topicsError && !topics.length && <Body tone="muted">Loading topics...</Body>}

      {chatTopic && (
        <View style={{ gap: 6 }}>
          <TopicBar
            topic={chatTopic}
            target="chat"
            onNewChat={chat.sessionId ? () => newChat(chatTopic.id) : undefined}
          />
          <WordChips words={chatTopic.words} />
        </View>
      )}

      {!!chatError && (
        <View>
          <ErrorText>{chatError}</ErrorText>
          {chatTopic && <Button label="Try again" onPress={() => newChat(chatTopic.id)} />}
        </View>
      )}

      {chat.sessionId && (
        <ChatSession
          key={chat.sessionId}
          sessionId={chat.sessionId}
          fresh={chat.fresh}
          onHasTurns={setChatHasTurns}
        />
      )}
    </View>
  );
}
