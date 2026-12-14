// One saved conversation: its messages with Sao's feedback, its review, and Continue to pick it
// up again in Talk.
import type { Session } from '@shared/apiClient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import ConversationReview from '@/components/talk/ConversationReview';
import MessageBubble from '@/components/talk/MessageBubble';
import Button from '@/components/ui/Button';
import LoadError from '@/components/ui/LoadError';
import Panel from '@/components/ui/Panel';
import { Title, Txt } from '@/components/ui/Text';
import { dateText } from '@/lib/format';
import { usePrefs } from '@/state/prefs';
import { useWorkspace } from '@/state/workspace';
import { useTheme } from '@/lib/theme';

export default function ConversationScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { openSession } = useWorkspace();
  const { prefs } = usePrefs();
  const [state, setState] = useState<{ key: string; detail: Session | null; error: string }>({
    key: '',
    detail: null,
    error: '',
  });
  const [attempt, setAttempt] = useState(0);
  const [showReview, setShowReview] = useState(false);
  const key = `${id}:${attempt}`;

  useEffect(() => {
    let cancelled = false;
    api
      .getSession(id)
      .then((detail) => !cancelled && setState({ key, detail, error: '' }))
      .catch((e: Error) => !cancelled && setState({ key, detail: null, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [id, key]);

  const detail = state.detail?.id === id ? state.detail : null;
  const error = state.key === key ? state.error : '';
  const turns = detail ? detail.messages.filter((m) => m.role === 'user').length : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 16, gap: 10 }}>
        <Button
          variant="ghost"
          icon="left"
          title={t('progress.allConversations')}
          onPress={() => router.back()}
        />
        {detail && (
          <Button
            icon="chat"
            title={t('progress.continue')}
            onPress={() => openSession(detail.id, detail.topic_id, detail.scenario?.id ?? null)}
          />
        )}
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 32, gap: 14 }}
      >
        {!!error && (
          <LoadError
            what={t('progress.conversationWhat')}
            message={error}
            onRetry={() => setAttempt((n) => n + 1)}
          />
        )}
        {!detail && !error && <Txt tone="mute">{t('common.loading')}</Txt>}
        {detail && (
          <>
            <View style={{ gap: 6 }}>
              <Title size="md" accent={detail.topic_name}>
                {detail.title || t('progress.untitled')}
              </Title>
              <Txt size="small" tone="mute">
                {`${dateText(detail.created_at)} · ${t('progress.turns', { count: turns })}`}
              </Txt>
            </View>

            {turns > 0 && (
              <View style={{ gap: 10, alignItems: 'flex-start' }}>
                <Button
                  variant="ghost"
                  icon="sparkle"
                  title={showReview ? t('progress.hideReview') : t('progress.showReview')}
                  onPress={() => setShowReview((v) => !v)}
                />
                {showReview && (
                  <Panel style={{ alignSelf: 'stretch' }}>
                    <ConversationReview sessionId={detail.id} lang={prefs.explainLang} />
                  </Panel>
                )}
              </View>
            )}

            <View style={{ gap: 12 }}>
              {detail.messages.map((m) => (
                <MessageBubble key={m.id} message={m} />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
