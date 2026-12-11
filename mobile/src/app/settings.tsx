// Settings, opened from the gear in the tab header: Sao's voice and speed, hands-free listening,
// the daily reminder (app only), theme, account and privacy, as on the web.
import Constants from 'expo-constants';
import { isEmbeddedLaunch, updateId } from 'expo-updates';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';
import type { ExplainLang } from '@shared/apiClient';
import { api, API_ORIGIN } from '@/api';
import ReminderDebug from '@/components/ReminderDebug';
import ReminderSettings from '@/components/settings/ReminderSettings';
import Segments from '@/components/Segments';
import Stepper from '@/components/ui/Stepper';
import { Body, Button, Card, Checkbox, ErrorText, Heading, Screen } from '@/components/ui';
import { useSay } from '@/hooks/useSay';
import { englishVoices, type Voice } from '@/speech';
import { useAuth } from '@/state/auth';
import { usePrefs } from '@/state/prefs';
import { saveMasteredCache, type ThemePref } from '@/storage';
import { useWorkspace } from '@/state/workspace';
import { useTheme } from '@/theme';

const EXPLAIN_LANGS = [
  { value: 'en', label: 'English' },
  { value: 'vi', label: 'Tiếng Việt' },
] as const satisfies readonly { value: ExplainLang; label: string }[];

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
  const { config } = useWorkspace();
  const say = useSay();
  const [voices, setVoices] = useState<Voice[]>([]);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    englishVoices().then(setVoices);
  }, []);
  const voice = voices.find((v) => v.id === prefs.voiceName);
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
      await saveMasteredCache(null); // this phone's copy belonged to the deleted account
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

        <Section title="Sao’s voice">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Body style={{ flex: 1 }}>
              {voice ? `${voice.name} (${voice.lang})` : "Phone's default voice"}
            </Body>
            <Button label="Change" accessibilityLabel="Change voice" onPress={() => router.push('/voices')} />
          </View>
          <Body tone="muted" bold style={{ fontSize: 14 }}>
            Speed
          </Body>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Stepper
              label="Speaking speed"
              value={prefs.rate}
              min={0.6}
              max={1.3}
              step={0.05}
              format={(v) => `${v.toFixed(2)}×`}
              onChange={(rate) => update({ rate })}
              lessLabel="Slower"
              moreLabel="Faster"
            />
            <Button label="🔊 Try" onPress={() => say('How was your day today?')} />
          </View>
          <Checkbox
            label="Listen automatically after Sao speaks"
            value={prefs.autoListen}
            onChange={(autoListen) => update({ autoListen })}
          />
        </Section>

        <Section title="Explanations">
          <Segments
            label="Explanation language"
            options={EXPLAIN_LANGS}
            value={prefs.explainLang}
            onChange={(explainLang) => update({ explainLang })}
          />
          <Body tone="muted" style={{ fontSize: 14 }}>
            {prefs.explainLang === 'vi'
              ? 'Sao giải thích lỗi và mẹo phát âm bằng tiếng Việt. Cuộc trò chuyện vẫn bằng tiếng Anh.'
              : 'The language of corrections and pronunciation tips. You still talk with Sao in English.'}
          </Body>
        </Section>

        <Section title="Daily reminder">
          <ReminderSettings />
        </Section>

        <Section title="Appearance">
          <Segments
            label="Theme"
            options={THEMES}
            value={prefs.theme}
            onChange={(theme) => update({ theme })}
          />
        </Section>

        <Section title="Feedback">
          <Body tone="muted">
            {config === null
              ? 'Checking...'
              : config.ai_enabled
                ? 'Sao checks your grammar and pronunciation.'
                : 'Sao is using scripted questions, no grading yet.'}
          </Body>
        </Section>

        {__DEV__ && (
          <Section title="Developer">
            <Button variant="ghost" label="Voice check" onPress={() => router.push('/voice-check')} />
            <ReminderDebug />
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
          <Body tone="muted">
            Version {Constants.expoConfig?.version}
            {/* An over-the-air update is running: its short id tells which fix this phone has. */}
            {!isEmbeddedLaunch && updateId ? ` · update ${updateId.slice(0, 8)}` : ''}
          </Body>
        </View>
      </Card>
    </Screen>
  );
}
