// Log in or create an account, on the meadow, with an EN/VI switch (the web's LoginPage).
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { privacyUrl } from '@/lib/api';
import Logo from '@/components/brand/Logo';
import Scene from '@/components/brand/Scene';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Checkbox from '@/components/ui/Checkbox';
import Field from '@/components/ui/Field';
import Panel from '@/components/ui/Panel';
import Segmented from '@/components/ui/Segmented';
import { Title, Txt } from '@/components/ui/Text';
import { LANGUAGES, resolveLanguage } from '@/lib/i18n';
import { useAuth } from '@/state/auth';
import { usePrefs } from '@/state/prefs';
import { loadRemember, type UiLang } from '@/lib/storage';
import { useTheme } from '@/lib/theme';

const MIN_PASSWORD = 6; // same rule as backend/app/services/auth.py

export default function Login() {
  const { t, i18n } = useTranslation();
  const { signIn } = useAuth();
  const { prefs, update } = usePrefs();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadRemember().then(setRemember);
  }, []);

  async function submit() {
    if (busy) return;
    if (!username.trim() || !password) return setError(t('auth.needBoth'));
    if (mode === 'register' && password.length < MIN_PASSWORD) return setError(t('auth.shortPassword'));
    setError('');
    setBusy(true);
    try {
      await signIn(username, password, { remember, register: mode === 'register' });
      // The layout's guard switches to the app once signed in.
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const registering = mode === 'register';
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Scene height="low" />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          paddingTop: insets.top + 8,
        }}
      >
        <Logo />
        <Segmented<UiLang>
          label={t('settings.language')}
          value={resolveLanguage(prefs.uiLang)}
          onChange={(uiLang) => update({ uiLang })}
          options={LANGUAGES.map((l) => ({ value: l.value, label: l.value.toUpperCase() }))}
        />
      </View>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: 20,
          paddingBottom: insets.bottom + 40,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center', alignItems: 'center', gap: 16 }}>
          <Badge withSao>{t('auth.badge')}</Badge>
          <Title size="lg" accent={t('auth.accent')} center>
            {t('auth.title')}
          </Title>
          <Panel style={{ alignSelf: 'stretch', gap: 14 }}>
            <Field
              label={t('auth.username')}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
            />
            <Field
              label={t('auth.password')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={registering ? 'new-password' : 'current-password'}
              textContentType={registering ? 'newPassword' : 'password'}
              returnKeyType="go"
              onSubmitEditing={submit}
            />
            <Checkbox label={t('auth.remember')} checked={remember} onChange={setRemember} />
            {!!error && (
              <View
                accessibilityRole="alert"
                style={{ padding: 10, borderRadius: 10, backgroundColor: colors.redSoft }}
              >
                <Txt size="small" tone="red">
                  {error}
                </Txt>
              </View>
            )}
            <Button
              size="lg"
              block
              busy={busy}
              title={busy ? t('auth.working') : registering ? t('auth.signUp') : t('auth.login')}
              onPress={submit}
            />
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 4,
              }}
            >
              <Txt size="small" tone="mute">
                {registering ? t('auth.haveAccount') : t('auth.newHere')}
              </Txt>
              <Button
                variant="text"
                title={registering ? t('auth.login') : t('auth.createAccount')}
                onPress={() => {
                  setMode(registering ? 'login' : 'register');
                  setError('');
                }}
              />
            </View>
            <Pressable
              accessibilityRole="link"
              onPress={() => Linking.openURL(privacyUrl(i18n.language))}
              style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'center' }}
            >
              <Txt size="small" tone="mute" style={{ textDecorationLine: 'underline' }}>
                {t('settings.privacy')}
              </Txt>
            </Pressable>
          </Panel>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
