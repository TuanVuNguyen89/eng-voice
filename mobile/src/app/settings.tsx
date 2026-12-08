// Settings, opened from the gear in the tab header. Voice and speech options arrive with the speech screens.
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';
import { api, API_ORIGIN } from '@/api';
import Segments from '@/components/Segments';
import { Body, Button, Card, ErrorText, Heading, Screen } from '@/components/ui';
import { useAuth } from '@/state/auth';
import { usePrefs } from '@/state/prefs';
import { saveMastered, type ThemePref } from '@/storage';
import { useTheme } from '@/theme';

const THEMES = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: '☀️ Light' },
  { value: 'dark', label: '🌙 Dark' },
] as const satisfies readonly { value: ThemePref; label: string }[];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        paddingVertical: 14,
        borderTopWidth: 2,
        borderStyle: 'dashed',
        borderColor: colors.divider,
        gap: 10,
      }}
    >
      <Heading size={17}>{title}</Heading>
      {children}
    </View>
  );
}

export default function Settings() {
  const router = useRouter();
  const { username, signOut } = useAuth();
  const { prefs, update } = usePrefs();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  function confirmDelete() {
    Alert.alert(
      'Delete your account?',
      `This deletes ${username}, every conversation and every voice recording. It cannot be undone.`,
      [
        { text: 'Keep my account', style: 'cancel' },
        { text: 'Delete forever', style: 'destructive', onPress: deleteAccount },
      ],
    );
  }

  async function deleteAccount() {
    setDeleting(true);
    setError('');
    try {
      await api.deleteAccount();
      await saveMastered(new Set()); // this phone's progress belonged to the deleted account
      signOut();
    } catch (e) {
      setError(`${(e as Error).message} Your account was not deleted.`);
      setDeleting(false);
    }
  }

  return (
    <Screen>
      <Card>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 6,
          }}
        >
          <Heading>Settings</Heading>
          <Button label="Done" onPress={() => router.back()} />
        </View>

        <Section title="Appearance">
          <Segments
            label="Theme"
            options={THEMES}
            value={prefs.theme}
            onChange={(theme) => update({ theme })}
          />
        </Section>

        {__DEV__ && (
          <Section title="Developer">
            <Button variant="ghost" label="Voice check" onPress={() => router.push('/voice-check')} />
          </Section>
        )}

        <Section title="Account">
          <Body>
            Signed in as <Body bold>{username}</Body>
          </Body>
          <Button label="Log out" onPress={signOut} />
        </Section>

        <Section title="Delete account">
          <Body tone="muted">Delete your account, conversations and recordings.</Body>
          {!!error && <ErrorText>{error}</ErrorText>}
          <Button
            variant="danger"
            label={deleting ? 'Deleting...' : 'Delete account'}
            busy={deleting}
            onPress={confirmDelete}
          />
        </Section>

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 6,
          }}
        >
          <Pressable
            accessibilityRole="link"
            onPress={() => Linking.openURL(`${API_ORIGIN}/privacy`)}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Body tone="muted" style={{ textDecorationLine: 'underline' }}>
              Privacy policy
            </Body>
          </Pressable>
          <Body tone="muted">Version {Constants.expoConfig?.version}</Body>
        </View>
      </Card>
    </Screen>
  );
}
