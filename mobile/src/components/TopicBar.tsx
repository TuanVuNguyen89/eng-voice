// The current topic above Chat and Practice: tap it to pick another. In Chat, "＋ New" starts a
// fresh conversation on the same topic.
import type { Topic } from '@shared/apiClient';
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Button } from '@/components/ui';
import type { TopicTarget } from '@/state/workspace';
import { fonts, shape, useTheme } from '@/theme';

export default function TopicBar({
  topic,
  target,
  onNewChat,
}: {
  topic: Topic;
  target: TopicTarget;
  onNewChat?: () => void;
}) {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable
        onPress={() => router.push({ pathname: '/topics', params: { for: target } })}
        accessibilityRole="button"
        accessibilityLabel={`Topic: ${topic.name}. Change topic`}
        style={({ pressed }) => ({
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          minHeight: shape.touch,
          paddingHorizontal: 12,
          borderRadius: 14,
          borderWidth: 2.5,
          borderColor: colors.line,
          backgroundColor: pressed ? colors.note : colors.surface,
        })}
      >
        <Text style={{ fontSize: 20 }}>{topic.icon}</Text>
        <Text
          numberOfLines={1}
          style={{ flex: 1, fontFamily: fonts.displayBold, fontSize: 18, color: colors.ink }}
        >
          {topic.name}
        </Text>
        <Text style={{ color: colors.ink }}>▾</Text>
      </Pressable>
      {onNewChat && <Button label="＋ New" onPress={onNewChat} accessibilityLabel="New conversation" />}
    </View>
  );
}
