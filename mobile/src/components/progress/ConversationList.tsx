// Every saved conversation, newest first, grouped by day, with search, a topic filter and delete.
// sessions: the list (null while loading). onOpen(id) opens one; onDelete(session) asks to delete.
import type { SessionListItem } from '@shared/apiClient';
import { groupSessions, topicsUsed } from '@shared/history';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import Icon from '@/components/ui/Icon';
import Panel from '@/components/ui/Panel';
import ScorePill from '@/components/ui/ScorePill';
import SearchField from '@/components/ui/SearchField';
import { Txt } from '@/components/ui/Text';
import { whenText } from '@/lib/format';
import { useTheme } from '@/lib/theme';

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={({ pressed }) => ({
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: on ? colors.inkStrong : colors.line,
        backgroundColor: on ? colors.btn : pressed ? colors.chipBg : colors.surface,
      })}
    >
      <Txt size="small" weight="medium" style={{ color: on ? colors.btnInk : colors.inkStrong }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export default function ConversationList({
  sessions,
  onOpen,
  onDelete,
}: {
  sessions: SessionListItem[] | null;
  onOpen: (s: SessionListItem) => void;
  onDelete: (s: SessionListItem) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('');

  const groups = useMemo(
    () => groupSessions(sessions || [], { query, topicId: topicFilter }),
    [sessions, query, topicFilter],
  );
  const topics = useMemo(() => topicsUsed(sessions || []), [sessions]);

  return (
    <View style={{ gap: 12 }}>
      <Txt weight="semibold" tone="inkStrong" accessibilityRole="header">
        {t('progress.conversations')}
        {sessions ? (
          <Txt size="small" tone="faint">
            {`  ${sessions.length}`}
          </Txt>
        ) : null}
      </Txt>

      {!!sessions?.length && (
        <>
          <SearchField value={query} onChange={setQuery} placeholder={t('progress.search')} />
          {topics.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              accessibilityLabel={t('progress.filter')}
              contentContainerStyle={{ gap: 6, paddingHorizontal: 20 }}
              style={{ marginHorizontal: -20, flexGrow: 0 }}
            >
              <Chip label={t('progress.allTopics')} on={!topicFilter} onPress={() => setTopicFilter('')} />
              {topics.map(([id, name]) => (
                <Chip key={id} label={name} on={topicFilter === id} onPress={() => setTopicFilter(id)} />
              ))}
            </ScrollView>
          )}
        </>
      )}

      {!sessions && <Txt tone="mute">{t('common.loading')}</Txt>}
      {sessions?.length === 0 && (
        <Panel style={{ gap: 6 }}>
          <Txt weight="semibold" tone="inkStrong">
            {t('progress.noConversations')}
          </Txt>
          <Txt size="small" tone="mute">
            {t('progress.noConversationsBody')}
          </Txt>
        </Panel>
      )}
      {!!sessions?.length && groups.length === 0 && <Txt tone="mute">{t('progress.noMatch')}</Txt>}

      {groups.map((g) => (
        <View key={g.key} style={{ gap: 8 }}>
          <Txt size="small" weight="semibold" tone="mute" accessibilityRole="header">
            {t(`progress.group.${g.key}`)}
          </Txt>
          <Panel padded={false}>
            {g.items.map((s, i) => (
              <View
                key={s.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  paddingRight: 8,
                  borderBottomWidth: i === g.items.length - 1 ? 0 : 1,
                  borderBottomColor: colors.line,
                }}
              >
                <Pressable
                  onPress={() => onOpen(s)}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    flex: 1,
                    gap: 2,
                    paddingVertical: 12,
                    paddingLeft: 14,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <Txt weight="semibold" tone="inkStrong" numberOfLines={1}>
                    {s.title || t('progress.untitled')}
                  </Txt>
                  <Txt size="small" tone="mute" numberOfLines={1}>
                    {`${s.topic_name} · ${whenText(s.created_at, g.key)} · ${t('progress.messages', {
                      count: s.message_count,
                    })}`}
                  </Txt>
                </Pressable>
                <ScorePill
                  score={s.avg_score}
                  label={s.avg_score !== null ? t('progress.avg', { score: s.avg_score }) : undefined}
                />
                <Pressable
                  onPress={() => onDelete(s)}
                  accessibilityRole="button"
                  accessibilityLabel={t('progress.deleteLabel', { title: s.title || s.topic_name })}
                  hitSlop={6}
                  style={({ pressed }) => ({
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: pressed ? colors.redSoft : 'transparent',
                  })}
                >
                  <Icon name="trash" size="sm" color={colors.mute} />
                </Pressable>
              </View>
            ))}
          </Panel>
        </View>
      ))}
    </View>
  );
}
