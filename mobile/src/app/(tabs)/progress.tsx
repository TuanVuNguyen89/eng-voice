// History: progress, then past conversations grouped by day. Tap one to read it again or
// continue it; Delete removes it with its recordings. Ported from the web's HistoryView.
import type { SessionListItem } from '@shared/apiClient';
import { groupSessions, topicsUsed, whenLabel } from '@shared/history';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { api } from '@/api';
import LoadError from '@/components/LoadError';
import Mascot from '@/components/brand/Mascot';
import ProgressCard from '@/components/ProgressCard';
import { Body, Button, Card, ErrorText, Heading, TabScreen, TextField } from '@/components/ui';
import { useWorkspace } from '@/state/workspace';
import { fonts, shape, useTheme } from '@/theme';

function FilterChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      style={{
        minHeight: shape.touch - 8,
        paddingHorizontal: 12,
        justifyContent: 'center',
        borderRadius: 999,
        borderWidth: 2,
        borderColor: colors.line,
        backgroundColor: on ? colors.sun : colors.surface,
      }}
    >
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: on ? colors.onAccent : colors.ink }}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function History() {
  const router = useRouter();
  const { colors } = useTheme();
  const { chat, chatTopic, newChat } = useWorkspace();
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(''); // the list itself could not be loaded
  const [error, setError] = useState(''); // a failed delete
  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [progressKey, setProgressKey] = useState(0); // reloads the progress card

  const refresh = useCallback(
    () =>
      api
        .listSessions()
        .then((list) => {
          setSessions(list);
          setLoadError('');
        })
        .catch((e: Error) => setLoadError(e.message))
        .finally(() => setLoading(false)),
    [],
  );

  // Every visit: the conversation just had in Chat should be here, and the progress up to date.
  useFocusEffect(
    useCallback(() => {
      refresh();
      setProgressKey((n) => n + 1);
    }, [refresh]),
  );

  async function pullToRefresh() {
    setRefreshing(true);
    setProgressKey((n) => n + 1);
    await refresh();
    setRefreshing(false);
  }

  const topics = useMemo(() => topicsUsed(sessions), [sessions]);
  const groups = useMemo(
    () => groupSessions(sessions, { query, topicId: topicFilter }),
    [sessions, query, topicFilter],
  );

  function confirmRemove(s: SessionListItem) {
    Alert.alert(
      'Delete this conversation?',
      'All messages, feedback and recordings in this conversation will be deleted. This cannot be undone.',
      [
        { text: 'Keep it', style: 'cancel' },
        { text: 'Delete forever', style: 'destructive', onPress: () => remove(s.id) },
      ],
    );
  }

  async function remove(id: string) {
    setError('');
    try {
      await api.deleteSession(id);
      setSessions((list) => list.filter((s) => s.id !== id));
      setProgressKey((n) => n + 1);
      // The conversation open in Chat is gone: start a fresh one there.
      if (id === chat.sessionId && chatTopic) newChat(chatTopic.id);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const filtering = !!query.trim() || !!topicFilter;

  return (
    <TabScreen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pullToRefresh} />}>
      <ProgressCard refreshKey={progressKey} />

      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Heading size={22}>Conversations</Heading>
        {!loadError && !loading && (
          <Body tone="muted">
            {sessions.length} {sessions.length === 1 ? 'conversation' : 'conversations'}
          </Body>
        )}
      </View>

      {sessions.length > 0 && (
        <View>
          <TextField
            label="Search conversations"
            value={query}
            onChangeText={setQuery}
            placeholder="A word from the title or topic"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          {topics.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              accessibilityRole="radiogroup"
              accessibilityLabel="Filter by topic"
              contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
            >
              <FilterChip label="All topics" on={!topicFilter} onPress={() => setTopicFilter('')} />
              {topics.map(([id, name]) => (
                <FilterChip
                  key={id}
                  label={name}
                  on={topicFilter === id}
                  onPress={() => setTopicFilter(id)}
                />
              ))}
            </ScrollView>
          )}
        </View>
      )}

      {!!error && <ErrorText>{error}</ErrorText>}
      {!!loadError && <LoadError what="your conversations" message={loadError} onRetry={refresh} />}
      {loading && <Body tone="muted">Loading...</Body>}
      {!loading && !loadError && sessions.length === 0 && (
        <Card style={{ alignItems: 'center', gap: 8 }}>
          <Mascot mood="idle" size={72} />
          <Heading size={20}>No conversations yet.</Heading>
          <Body tone="muted" style={{ textAlign: 'center' }}>
            Say at least one sentence to Sao and the conversation will be saved here.
          </Body>
        </Card>
      )}
      {!loading && sessions.length > 0 && groups.length === 0 && filtering && (
        <Body tone="muted">No conversation matches your search.</Body>
      )}

      {groups.map((g) => (
        <View key={g.name} style={{ gap: 10 }}>
          <Heading size={17} style={{ color: colors.muted }}>
            {g.name}
          </Heading>
          {g.items.map((s) => (
            <View
              key={s.id}
              style={{
                flexDirection: 'row',
                alignItems: 'stretch',
                borderWidth: shape.edge,
                borderColor: colors.line,
                borderRadius: 18,
                backgroundColor: colors.surface,
                boxShadow: `${shape.popSm}px ${shape.popSm}px 0 ${colors.shade}`,
                overflow: 'hidden',
              }}
            >
              <Pressable
                onPress={() => router.push({ pathname: '/conversation/[id]', params: { id: s.id } })}
                accessibilityRole="button"
                accessibilityHint="Opens the conversation"
                style={({ pressed }) => ({
                  flex: 1,
                  padding: 12,
                  gap: 4,
                  backgroundColor: pressed ? colors.note : 'transparent',
                })}
              >
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  <Body bold style={{ fontSize: 13 }}>
                    {s.topic_name}
                  </Body>
                  {s.avg_score != null && (
                    <Body tone="muted" bold style={{ fontSize: 13 }}>
                      · avg {s.avg_score}
                    </Body>
                  )}
                </View>
                <Body bold numberOfLines={2}>
                  {s.title || 'No messages yet'}
                </Body>
                <Body tone="muted" style={{ fontSize: 13 }}>
                  {whenLabel(s.created_at, g.name)} · {s.message_count} messages
                </Body>
              </Pressable>
              <View style={{ justifyContent: 'center', paddingRight: 10 }}>
                <Button
                  variant="danger"
                  label="Delete"
                  accessibilityLabel={`Delete conversation: ${s.title || s.topic_name}`}
                  onPress={() => confirmRemove(s)}
                />
              </View>
            </View>
          ))}
        </View>
      ))}
    </TabScreen>
  );
}
