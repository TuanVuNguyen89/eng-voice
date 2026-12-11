// Log in or create an account. Port of frontend/src/components/AuthView.jsx.
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, View } from 'react-native';
import { API_ORIGIN } from '@/api';
import Mascot from '@/components/brand/Mascot';
import { Body, Button, Card, Checkbox, ErrorText, Heading, Screen, TextField } from '@/components/ui';
import { useAuth } from '@/state/auth';
import { loadRemember } from '@/storage';
import { useTheme } from '@/theme';

const MIN_PASSWORD = 6; // same rule as backend/app/auth.py

export default function Login() {
  const { signIn } = useAuth();
  const { colors } = useTheme();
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
    if (!username.trim() || !password) return setError('Enter both username and password');
    if (mode === 'register' && password.length < MIN_PASSWORD) {
      return setError(`Password must be at least ${MIN_PASSWORD} characters`);
    }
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

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View
          style={{ flex: 1, justifyContent: 'center', width: '100%', maxWidth: 420, alignSelf: 'center' }}
        >
          <Card>
            <View style={{ alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <Mascot mood="happy" size={96} />
              <Heading size={26} style={{ textAlign: 'center' }}>
                Speak English with Sao
              </Heading>
              <Body tone="muted" style={{ textAlign: 'center' }}>
                Talk out loud, get friendly feedback on your grammar and pronunciation.
              </Body>
            </View>
            <View style={{ height: 3, backgroundColor: colors.divider, marginVertical: 12 }} />
            <Heading size={21} style={{ textAlign: 'center', marginBottom: 4 }}>
              {mode === 'login' ? 'Log in' : 'Create account'}
            </Heading>

            <TextField
              label="Username"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
            />
            <TextField
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              textContentType={mode === 'login' ? 'password' : 'newPassword'}
              returnKeyType="go"
              onSubmitEditing={submit}
            />
            <Checkbox label="Remember me on this device" value={remember} onChange={setRemember} />
            {!!error && <ErrorText>{error}</ErrorText>}

            <View style={{ gap: 12, marginTop: 12 }}>
              <Button
                variant="primary"
                label={busy ? 'Working...' : mode === 'login' ? 'Log in' : 'Sign up and start'}
                busy={busy}
                onPress={submit}
              />
              <Button
                label={mode === 'login' ? 'No account yet? Sign up' : 'Already have an account? Log in'}
                onPress={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
              />
            </View>
            <Pressable
              accessibilityRole="link"
              onPress={() => Linking.openURL(`${API_ORIGIN}/privacy`)}
              style={{ alignSelf: 'center', marginTop: 14, minHeight: 44, justifyContent: 'center' }}
            >
              <Body tone="muted" style={{ textDecorationLine: 'underline', fontSize: 14 }}>
                Privacy policy
              </Body>
            </Pressable>
          </Card>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
