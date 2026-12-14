// Settings → Send feedback: a bug, an idea or anything else, straight to the team.
import type { ApiError } from '@shared/apiClient';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import Segmented from '@/components/ui/Segmented';
import { Title, Txt } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

type Kind = 'bug' | 'idea' | 'other';
const KINDS: Kind[] = ['bug', 'idea', 'other'];

export default function Feedback() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<Kind>('bug');
  const [message, setMessage] = useState('');
  const [state, setState] = useState({ busy: false, sent: false, error: '' });

  async function send() {
    if (!message.trim() || state.busy) return;
    setState({ busy: true, sent: false, error: '' });
    try {
      await api.sendFeedback(
        kind,
        message.trim(),
        `${Platform.OS} ${Constants.expoConfig?.version ?? ''}`.trim(),
      );
      setState({ busy: false, sent: true, error: '' });
    } catch (e) {
      const err = e as ApiError;
      setState({ busy: false, sent: false, error: err.limit ? err.message : t('sendFeedback.failed') });
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 18 }}
      >
        <View style={{ flex: 1 }}>
          <Title size="md">{t('sendFeedback.title')}</Title>
        </View>
        <Button variant="ghost" icon="x" iconOnly title={t('common.close')} onPress={() => router.back()} />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + 32 }}
      >
        {state.sent ? (
          <>
            <Txt>{t('sendFeedback.thanks')}</Txt>
            <Button title={t('sendFeedback.close')} onPress={() => router.back()} />
          </>
        ) : (
          <>
            <Txt size="small" tone="mute">
              {t('sendFeedback.intro')}
            </Txt>
            <Segmented<Kind>
              label={t('sendFeedback.kind')}
              value={kind}
              onChange={setKind}
              options={KINDS.map((k) => ({ value: k, label: t(`sendFeedback.kinds.${k}`) }))}
              stretch
            />
            <Field
              label={t('sendFeedback.message')}
              value={message}
              onChangeText={setMessage}
              placeholder={t(`sendFeedback.placeholder.${kind}`)}
              multiline
              maxLength={2000}
              autoFocus
              style={{ minHeight: 140 }}
            />
            {!!state.error && (
              <Txt size="small" tone="red" accessibilityRole="alert">
                {state.error}
              </Txt>
            )}
            <Button
              icon="send"
              title={state.busy ? t('sendFeedback.sending') : t('sendFeedback.send')}
              disabled={!message.trim() || state.busy}
              onPress={send}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
