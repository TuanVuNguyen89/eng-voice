// One past conversation: the transcript with feedback and recordings, and Continue to pick it
// up again in Chat.
import type { Session } from '@shared/apiClient';
import { formatDate } from '@shared/history';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/api';
import AudioClip from '@/components/learning/AudioClip';
import Feedback from '@/components/Feedback';
import LoadError from '@/components/LoadError';
import MessageRow, { BubbleText } from '@/components/MessageRow';
import { Body, Button, Heading } from '@/components/ui';
import { useWorkspace } from '@/state/workspace';
import { useTheme } from '@/theme';

export default function Conversation() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { openSession } = useWorkspace();
  const [detail, setDetail] = useState<Session | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api
      .getSession(id)
      .then(setDetail)
      .catch((e: Error) => setError(e.message));
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    api
      .getSession(id)
      .then((s) => !cancelled && setDetail(s))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const turns = detail ? detail.messages.filter((m) => m.role === 'user').length : 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top', 'left', 'right']}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 14, gap: 10 }}>
        <Button label="← All conversations" onPress={() => router.back()} />
        {detail && (
          <Button
            variant="primary"
            label="Continue"
            onPress={() => openSession(detail.id, detail.topic_id)}
          />
        )}
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 30, gap: 6 }}>
        {!!error && <LoadError what="this conversation" message={error} onRetry={load} />}
        {!detail && !error && <Body tone="muted">Loading...</Body>}
        {detail && (
          <>
            <Body bold>{detail.topic_name}</Body>
            <Heading size={22}>{detail.title || 'No messages yet'}</Heading>
            <Body tone="muted" style={{ marginBottom: 8 }}>
              {formatDate(detail.created_at)} · {turns} {turns === 1 ? 'turn' : 'turns'}
            </Body>
            {detail.messages.map((m) => (
              <MessageRow
                key={m.id}
                sender={m.role}
                after={m.role === 'user' && m.feedback && <Feedback feedback={m.feedback} />}
              >
                <BubbleText sender={m.role}>{m.text}</BubbleText>
                {!!m.audio_url && <AudioClip url={m.audio_url} />}
              </MessageRow>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
