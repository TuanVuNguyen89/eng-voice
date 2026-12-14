// Settings → Password → Change: a new password; the server signs every other device out.
import type { ApiError } from '@shared/apiClient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import { Title, Txt } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

export default function ChangePassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [state, setState] = useState<{ busy: boolean; ended: number | null; error: string }>({
    busy: false,
    ended: null,
    error: '',
  });

  async function save() {
    if (state.busy) return;
    let error = '';
    if (next.length < 6) error = t('account.short');
    else if (next !== again) error = t('account.mismatch');
    else if (next === current) error = t('account.same');
    if (error) {
      setState({ busy: false, ended: null, error });
      return;
    }
    setState({ busy: true, ended: null, error: '' });
    try {
      const r = await api.changePassword(current, next);
      setState({ busy: false, ended: r.ended, error: '' });
    } catch (e) {
      const err = e as ApiError;
      const message =
        err.status === 401 ? t('account.wrongCurrent') : err.limit ? err.message : t('account.failed');
      setState({ busy: false, ended: null, error: message });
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
          <Title size="md">{t('account.changeTitle')}</Title>
        </View>
        <Button variant="ghost" icon="x" iconOnly title={t('common.close')} onPress={() => router.back()} />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + 32 }}
      >
        {state.ended !== null ? (
          <>
            <Txt accessibilityRole="alert">
              {t('account.changed')}{' '}
              {state.ended > 0 ? t('account.changedOthers', { count: state.ended }) : ''}
            </Txt>
            <Button title={t('account.close')} onPress={() => router.back()} />
          </>
        ) : (
          <>
            <Field
              label={t('account.current')}
              value={current}
              onChangeText={setCurrent}
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
              autoFocus
            />
            <Field
              label={t('account.new')}
              value={next}
              onChangeText={setNext}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
            />
            <Field
              label={t('account.confirm')}
              value={again}
              onChangeText={setAgain}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              onSubmitEditing={save}
            />
            {!!state.error && (
              <Txt size="small" tone="red" accessibilityRole="alert">
                {state.error}
              </Txt>
            )}
            <Button
              title={state.busy ? t('account.saving') : t('account.save')}
              disabled={state.busy || !current || !next || !again}
              onPress={save}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
