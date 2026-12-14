// Progress: the learner's level, a note from Sao, their numbers, the last 14 days, and every
// saved conversation (which opens on its own screen, and can be continued in Talk).
import type { Progress, SessionListItem } from '@shared/apiClient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { api } from '@/lib/api';
import Mascot from '@/components/brand/Mascot';
import Scene from '@/components/brand/Scene';
import ActivityChart from '@/components/progress/ActivityChart';
import ConversationList from '@/components/progress/ConversationList';
import LevelResult from '@/components/progress/LevelResult';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import LoadError from '@/components/ui/LoadError';
import Panel from '@/components/ui/Panel';
import Stat from '@/components/ui/Stat';
import { Title, Txt } from '@/components/ui/Text';
import { dateText } from '@/lib/format';
import { useProgress } from '@/state/progress';
import { useWorkspace } from '@/state/workspace';
import { useTheme } from '@/lib/theme';

/** A short note from Sao about the learner's practice, from their own numbers. */
function SaoNote({ data, focus }: { data: Progress; focus?: string }) {
  const { t } = useTranslation();
  let note;
  if (data.total_turns === 0) note = t('progress.note.new');
  else if (data.today_turns > 0) note = t('progress.note.today', { count: data.today_turns });
  else if (data.streak > 0) note = t('progress.note.keep', { count: data.streak });
  else note = t('progress.note.back');
  return (
    <Panel style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
      <Mascot size={32} decorative />
      <Txt style={{ flex: 1 }}>
        <Txt weight="semibold" tone="inkStrong">
          {t('progress.note.from')}
        </Txt>
        {` ${note}`}
        {focus ? ` ${t('progress.note.focus', { focus })}` : ''}
      </Txt>
    </Panel>
  );
}

export default function ProgressTab() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const progress = useProgress();
  const { chat, leaveChat } = useWorkspace();
  const [sessions, setSessions] = useState<SessionListItem[] | null>(null);
  const [listError, setListError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [pending, setPending] = useState<SessionListItem | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showLevel, setShowLevel] = useState(false);
  const latest = progress.placement;
  const data = progress.data;

  const refreshList = useCallback(
    () =>
      api
        .listSessions()
        .then((list) => {
          setSessions(list);
          setListError('');
        })
        .catch((e: Error) => setListError(e.message)),
    [],
  );

  // Every visit: the conversation just had in Talk should be here, and the numbers up to date.
  const { reload } = progress;
  useFocusEffect(
    useCallback(() => {
      refreshList();
      reload();
    }, [refreshList, reload]),
  );

  async function pullToRefresh() {
    setRefreshing(true);
    reload();
    await refreshList();
    setRefreshing(false);
  }

  async function confirmDelete() {
    const s = pending;
    setPending(null);
    if (!s) return;
    setDeleteError('');
    try {
      await api.deleteSession(s.id);
      setSessions((list) => (list ? list.filter((x) => x.id !== s.id) : list));
      reload();
      if (s.id === chat.sessionId) leaveChat(); // it was open in Talk
    } catch (e) {
      setDeleteError((e as Error).message);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pullToRefresh} />}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ padding: 20, paddingBottom: 44, gap: 16, flexGrow: 1 }}>
          <Title
            size="md"
            accent={
              latest
                ? t('progress.level', { level: latest.level, name: t(`level.name.${latest.level}`) })
                : t('progress.noLevel')
            }
          >
            {t('progress.title')}
          </Title>
          <View style={{ alignItems: 'flex-start' }}>
            <Button
              variant={latest ? 'ghost' : 'primary'}
              title={latest ? t('progress.retake') : t('progress.findLevel')}
              onPress={() => router.push('/placement')}
            />
          </View>

          {data && <SaoNote data={data} focus={latest?.focus?.[0]} />}
          {!!progress.error && (
            <LoadError what={t('progress.what')} message={progress.error} onRetry={reload} />
          )}

          {data && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Stat tone="flame" value={data.streak} label={t('progress.streak', { count: data.streak })} />
              <Stat value={data.today_turns} label={t('progress.todayTurns')} />
              <Stat tone="blue" value={data.avg_score_7d ?? '—'} label={t('progress.avg7')} />
              <Stat value={data.total_turns} label={t('progress.total')} />
            </View>
          )}
          {data && <ActivityChart days={data.days} />}

          {latest && (
            <Panel style={{ gap: 14 }}>
              <Pressable
                onPress={() => setShowLevel((v) => !v)}
                accessibilityRole="button"
                accessibilityState={{ expanded: showLevel }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.blueSoft,
                  }}
                >
                  <Txt weight="bold" tone="blue">
                    {latest.level}
                  </Txt>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt weight="semibold" tone="inkStrong">
                    {t('progress.levelDetails')}
                  </Txt>
                  <Txt size="small" tone="mute">
                    {`${t('progress.tested', { date: dateText(latest.created_at) })} · ${t(
                      'progress.practiceAt',
                      {
                        level: t(`level.practice.${latest.practice_level}`),
                      },
                    )}`}
                  </Txt>
                </View>
                <Txt size="small" tone="blue" weight="medium">
                  {showLevel ? t('common.hide') : t('common.show')}
                </Txt>
              </Pressable>
              {showLevel && <LevelResult result={latest} />}
            </Panel>
          )}

          {!!deleteError && (
            <View
              accessibilityRole="alert"
              style={{ padding: 10, borderRadius: 10, backgroundColor: colors.redSoft }}
            >
              <Txt size="small" tone="red">
                {deleteError}
              </Txt>
            </View>
          )}
          {!!listError && !sessions ? (
            <LoadError what={t('progress.conversationsWhat')} message={listError} onRetry={refreshList} />
          ) : (
            <ConversationList
              sessions={sessions}
              onOpen={(s) => router.push({ pathname: '/conversation/[id]', params: { id: s.id } })}
              onDelete={setPending}
            />
          )}
        </View>
        <Scene height="footer" />
      </ScrollView>

      <ConfirmDialog
        open={!!pending}
        danger
        title={t('progress.deleteTitle')}
        message={t('progress.deleteBody')}
        confirmLabel={t('progress.deleteConfirm')}
        cancelLabel={t('common.keepIt')}
        onConfirm={confirmDelete}
        onCancel={() => setPending(null)}
      />
    </View>
  );
}
