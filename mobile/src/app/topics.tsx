// "What should we talk about?": topics in groups, then role-plays (from Talk only), with a search
// box. Opened from Talk (?for=chat) or Practice (?for=practice) as a modal.
import type { Scenario, Topic } from '@shared/apiClient';
import { scenarioStyle, TOPIC_GROUPS, topicStyle } from '@shared/topicStyle';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/components/ui/Button';
import Icon, { type IconName } from '@/components/ui/Icon';
import LoadError from '@/components/ui/LoadError';
import SearchField from '@/components/ui/SearchField';
import { Title, Txt } from '@/components/ui/Text';
import { useWorkspace, type TopicTarget } from '@/state/workspace';
import { useTheme } from '@/lib/theme';

function Chip({
  icon,
  color,
  name,
  hint,
  on,
  onPress,
}: {
  icon: string;
  color: string;
  name: string;
  hint?: string;
  on: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityHint={hint}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        minHeight: 44,
        paddingHorizontal: 14,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: on ? colors.inkStrong : colors.line,
        backgroundColor: on ? colors.btn : pressed ? colors.chipBg : colors.surface,
      })}
    >
      <Icon name={icon as IconName} size="md" color={on ? colors.btnInk : color} />
      <Txt size="small" weight="medium" style={{ color: on ? colors.btnInk : colors.inkStrong }}>
        {name}
      </Txt>
    </Pressable>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Txt size="small" weight="semibold" tone="mute" accessibilityRole="header">
        {title}
        {hint ? <Txt size="small" tone="faint">{` · ${hint}`}</Txt> : null}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
    </View>
  );
}

export default function Topics() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ for?: string }>();
  const target: TopicTarget = params.for === 'practice' ? 'practice' : 'chat';
  const { topics, scenarios, topicsError, reloadTopics, chat, topic, pickTopic, pickScenario } =
    useWorkspace();
  const [query, setQuery] = useState('');

  const talking = target === 'chat' && !!chat.sessionId;
  const activeTopicId = talking ? (chat.scenarioId ? null : chat.topicId) : topic?.id;
  const activeScenarioId = talking ? chat.scenarioId : null;

  const q = query.trim().toLowerCase();
  const matches = (item: Topic | Scenario) => !q || item.name.toLowerCase().includes(q);
  const groups = TOPIC_GROUPS.map((g) => ({
    id: g,
    items: topics.filter((x) => topicStyle(x.id).group === g && matches(x)),
  })).filter((g) => g.items.length);
  const roleplays = target === 'chat' ? scenarios.filter(matches) : [];
  const nothing = !groups.length && !roleplays.length;

  function choose(pick: () => void) {
    router.back();
    pick();
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 18, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Title size="md">{t('topics.title')}</Title>
          </View>
          <Button variant="ghost" icon="x" iconOnly title={t('common.close')} onPress={() => router.back()} />
        </View>
        <SearchField value={query} onChange={setQuery} placeholder={t('topics.search')} />
      </View>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 22, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {!!topicsError && <LoadError what={t('topics.what')} message={topicsError} onRetry={reloadTopics} />}
        {groups.map((g) => (
          <Group key={g.id} title={t(`topics.group.${g.id}`)}>
            {g.items.map((x) => (
              <Chip
                key={x.id}
                {...topicStyle(x.id)}
                name={x.name}
                on={x.id === activeTopicId}
                onPress={() => choose(() => pickTopic(x.id, target))}
              />
            ))}
          </Group>
        ))}
        {roleplays.length > 0 && (
          <Group title={t('topics.roleplays')} hint={t('topics.roleplaysHint')}>
            {roleplays.map((s) => (
              <Chip
                key={s.id}
                {...scenarioStyle(s.id)}
                name={s.name}
                hint={t('talk.roles', { sao: s.sao_role, you: s.learner_role })}
                on={s.id === activeScenarioId}
                onPress={() => choose(() => pickScenario(s.id))}
              />
            ))}
          </Group>
        )}
        {nothing && !topicsError && (
          <Txt tone="mute">
            {topics.length ? t('topics.none', { query: query.trim() }) : t('common.loading')}
          </Txt>
        )}
      </ScrollView>
    </View>
  );
}
