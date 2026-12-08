// The topic picker, opened from the topic bar in Chat (?for=chat) or Practice (?for=practice).
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LoadError from '@/components/LoadError';
import { Body, Button, Heading, TextField } from '@/components/ui';
import { useWorkspace, type TopicTarget } from '@/state/workspace';
import { fonts, shape, useTheme } from '@/theme';

export default function Topics() {
  const router = useRouter();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ for?: string }>();
  const target: TopicTarget = params.for === 'practice' ? 'practice' : 'chat';
  const { topics, topicsError, reloadTopics, chatTopic, practiceTopic, pickTopic } = useWorkspace();
  const activeId = (target === 'chat' ? chatTopic : practiceTopic)?.id;
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const list = q ? topics.filter((t) => t.name.toLowerCase().includes(q)) : topics;

  function pick(id: string) {
    router.back();
    pickTopic(id, target);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top', 'left', 'right']}>
      <View style={{ paddingHorizontal: 18, paddingTop: 12, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Heading>{target === 'chat' ? 'Talk about' : 'Practice topic'}</Heading>
          <Button label="Close" onPress={() => router.back()} />
        </View>
        <TextField
          label="Search topics"
          value={query}
          onChangeText={setQuery}
          placeholder="Food, travel, work..."
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingTop: 6, gap: 10 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {!!topicsError && <LoadError what="topics" message={topicsError} onRetry={reloadTopics} />}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {list.map((t) => {
            const active = t.id === activeId;
            return (
              <Pressable
                key={t.id}
                onPress={() => pick(t.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => ({
                  flexGrow: 1,
                  flexBasis: '45%',
                  minHeight: shape.touch + 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  paddingHorizontal: 12,
                  borderRadius: 14,
                  borderWidth: shape.edge,
                  borderColor: colors.line,
                  backgroundColor: active ? colors.mint : pressed ? colors.note : colors.surface,
                  boxShadow: `${shape.popSm}px ${shape.popSm}px 0 ${colors.shade}`,
                  transform: [{ rotate: active ? '-1.5deg' : '0deg' }],
                })}
              >
                <Text style={{ fontSize: 22 }}>{t.icon}</Text>
                <Text
                  style={{
                    flexShrink: 1,
                    fontFamily: fonts.bodyBold,
                    fontSize: 15,
                    color: active ? colors.onAccent : colors.ink,
                  }}
                >
                  {t.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {list.length === 0 && !topicsError && (
          <Body tone="muted">
            {topics.length ? `No topic matches “${query.trim()}”.` : 'Loading topics...'}
          </Body>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
