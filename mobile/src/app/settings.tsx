// Settings, opened from the header: Sao's voice and speed, hands-free listening, the language,
// explanations, theme, the daily reminder (app only), the account and privacy, as on the web.
import type { ExplainLang } from '@shared/apiClient';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { isEmbeddedLaunch, updateId } from 'expo-updates';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, privacyUrl } from '@/lib/api';
import ReminderDebug from '@/components/settings/ReminderDebug';
import Devices from '@/components/settings/Devices';
import PlanUsage from '@/components/settings/PlanUsage';
import ReminderSettings from '@/components/settings/ReminderSettings';
import SettingRow from '@/components/settings/SettingRow';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Panel from '@/components/ui/Panel';
import Segmented from '@/components/ui/Segmented';
import Stepper from '@/components/ui/Stepper';
import { Title, Txt } from '@/components/ui/Text';
import Toggle from '@/components/ui/Toggle';
import { useSay } from '@/hooks/useSay';
import { LANGUAGES, resolveLanguage } from '@/lib/i18n';
import { englishVoices, type Voice } from '@/lib/speech';
import { useAuth } from '@/state/auth';
import { usePrefs } from '@/state/prefs';
import { useWorkspace } from '@/state/workspace';
import { saveMasteredCache, type ThemePref, type UiLang } from '@/lib/storage';
import { useTheme } from '@/lib/theme';

const THEMES: ThemePref[] = ['system', 'light', 'dark'];
// Reminders are local notifications: the app has them, the web preview does not.
const HAS_REMINDERS = Platform.OS !== 'web';

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Txt size="small" weight="semibold" tone="mute" accessibilityRole="header">
        {title}
      </Txt>
      <Panel style={{ paddingVertical: 0 }}>{children}</Panel>
    </View>
  );
}

export default function Settings() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { username, signOut } = useAuth();
  const { prefs, update } = usePrefs();
  const { config } = useWorkspace();
  const say = useSay();
  const [voices, setVoices] = useState<Voice[]>([]);
  const [deleting, setDeleting] = useState<{ busy: boolean; error: string } | null>(null);

  useEffect(() => {
    englishVoices().then(setVoices);
  }, []);
  const voice = voices.find((v) => v.id === prefs.voiceName);
  const feedback =
    config === null ? t('settings.checking') : config.ai_enabled ? t('settings.aiOn') : t('settings.aiOff');

  async function deleteAccount() {
    setDeleting({ busy: true, error: '' });
    try {
      await api.deleteAccount();
      await saveMasteredCache(null); // this phone's copy belonged to the deleted account
      signOut();
    } catch (e) {
      setDeleting({ busy: false, error: t('settings.deleteFailed', { error: (e as Error).message }) });
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 18 }}
      >
        <View style={{ flex: 1 }}>
          <Title size="md">{t('settings.title')}</Title>
        </View>
        <Button variant="ghost" icon="x" iconOnly title={t('common.close')} onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 22, paddingBottom: insets.bottom + 32 }}>
        <Group title={t('settings.voiceGroup')}>
          <SettingRow
            first
            label={t('settings.voice')}
            hint={voice ? `${voice.name} (${voice.lang})` : t('settings.phoneVoice')}
          >
            <Button
              variant="ghost"
              title={t('settings.change')}
              accessibilityLabel={t('settings.changeVoice')}
              onPress={() => router.push('/voices')}
            />
          </SettingRow>
          <SettingRow label={t('settings.speed')} stack>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Stepper
                label={t('settings.speed')}
                value={prefs.rate}
                min={0.6}
                max={1.3}
                step={0.05}
                format={(v) => `${v.toFixed(2)}×`}
                onChange={(rate) => update({ rate })}
                lessLabel={t('settings.slower')}
                moreLabel={t('settings.faster')}
              />
              <Button
                variant="text"
                icon="volume"
                title={t('settings.tryVoice')}
                onPress={() => say(t('settings.trySample'))}
              />
            </View>
          </SettingRow>
          <SettingRow label={t('settings.handsFree')} hint={t('settings.handsFreeHint')}>
            <Toggle
              value={prefs.autoListen}
              onChange={(autoListen) => update({ autoListen })}
              label={t('settings.handsFree')}
            />
          </SettingRow>
        </Group>

        <Group title={t('settings.appGroup')}>
          <SettingRow first label={t('settings.language')} stack>
            <Segmented<UiLang>
              label={t('settings.language')}
              value={resolveLanguage(prefs.uiLang)}
              onChange={(uiLang) => update({ uiLang })}
              options={LANGUAGES}
              stretch
            />
          </SettingRow>
          <SettingRow label={t('settings.explain')} hint={t('settings.explainHint')} stack>
            <Segmented<ExplainLang>
              label={t('settings.explain')}
              value={prefs.explainLang}
              onChange={(explainLang) => update({ explainLang })}
              options={LANGUAGES}
              stretch
            />
          </SettingRow>
          <SettingRow label={t('settings.theme')} stack>
            <Segmented<ThemePref>
              label={t('settings.theme')}
              value={prefs.theme}
              onChange={(theme) => update({ theme })}
              options={THEMES.map((v) => ({ value: v, label: t(`settings.themes.${v}`) }))}
              stretch
            />
          </SettingRow>
          <SettingRow label={t('settings.feedback')} hint={feedback} />
        </Group>

        {HAS_REMINDERS && (
          <Group title={t('reminder.group')}>
            <ReminderSettings />
          </Group>
        )}

        {__DEV__ && (
          <Group title={t('settings.developer')}>
            <SettingRow first label={t('settings.voiceCheck')}>
              <Button
                variant="ghost"
                icon="right"
                iconOnly
                title={t('settings.voiceCheck')}
                onPress={() => router.push('/voice-check')}
              />
            </SettingRow>
            {HAS_REMINDERS && (
              <View style={{ paddingBottom: 12 }}>
                <ReminderDebug />
              </View>
            )}
          </Group>
        )}

        <Group title={t('settings.accountGroup')}>
          <SettingRow first label={t('settings.signedInAs', { username })}>
            <Button variant="ghost" icon="logout" title={t('settings.logout')} onPress={signOut} />
          </SettingRow>
          <PlanUsage />
          <SettingRow label={t('account.password')} hint={t('account.passwordHint')}>
            <Button
              variant="ghost"
              icon="edit"
              title={t('account.change')}
              accessibilityLabel={t('account.changeTitle')}
              onPress={() => router.push('/password')}
            />
          </SettingRow>
          <Devices />
          <SettingRow label={t('sendFeedback.row')} hint={t('sendFeedback.rowHint')}>
            <Button
              variant="ghost"
              icon="chat"
              title={t('sendFeedback.open')}
              accessibilityLabel={t('sendFeedback.title')}
              onPress={() => router.push('/feedback')}
            />
          </SettingRow>
          <SettingRow label={t('settings.delete')} hint={t('settings.deleteHint')}>
            <Button
              variant="danger"
              icon="trash"
              iconOnly
              title={t('settings.delete')}
              onPress={() => setDeleting({ busy: false, error: '' })}
            />
          </SettingRow>
        </Group>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Pressable
            accessibilityRole="link"
            onPress={() => Linking.openURL(privacyUrl(i18n.language))}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Txt size="small" tone="blue">
              {t('settings.privacy')}
            </Txt>
          </Pressable>
          <Txt size="caption" tone="faint">
            {t('settings.version', { version: Constants.expoConfig?.version })}
            {/* An over-the-air update is running: its short id tells which fix this phone has. */}
            {!isEmbeddedLaunch && updateId ? ` · ${t('settings.update', { id: updateId.slice(0, 8) })}` : ''}
          </Txt>
        </View>
      </ScrollView>

      <ConfirmDialog
        open={!!deleting}
        danger
        busy={deleting?.busy}
        title={t('settings.deleteTitle')}
        message={deleting?.error || t('settings.deleteBody', { username })}
        confirmLabel={deleting?.busy ? t('common.deleting') : t('settings.deleteConfirm')}
        cancelLabel={t('settings.deleteCancel')}
        onConfirm={deleteAccount}
        onCancel={() => setDeleting(null)}
      />
    </View>
  );
}
