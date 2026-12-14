// Choosing Sao's voice from the phone's English voices. Tapping one selects it and says a line.
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import Panel from '@/components/ui/Panel';
import { Title, Txt } from '@/components/ui/Text';
import { englishVoices, speak, type Voice } from '@/lib/speech';
import { usePrefs } from '@/state/prefs';
import { useTheme } from '@/lib/theme';

export default function Voices() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { prefs, update } = usePrefs();
  const [voices, setVoices] = useState<Voice[] | null>(null);

  useEffect(() => {
    englishVoices().then(setVoices);
  }, []);

  function choose(id: string) {
    update({ voiceName: id });
    speak(t('settings.voiceSample'), { voiceName: id, rate: prefs.rate });
  }

  const options = [{ id: '', name: t('settings.phoneVoice'), lang: '' }, ...(voices ?? [])];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 18 }}
      >
        <View style={{ flex: 1 }}>
          <Title size="md">{t('settings.voiceGroup')}</Title>
        </View>
        <Button variant="ghost" icon="x" iconOnly title={t('common.close')} onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: insets.bottom + 32 }}>
        <Txt size="small" tone="mute">
          {t('settings.voicesHint')}
        </Txt>
        {voices === null && <Txt tone="mute">{t('settings.voicesLoading')}</Txt>}
        <Panel padded={false} accessibilityRole="radiogroup" accessibilityLabel={t('settings.voiceGroup')}>
          {options.map((v, i) => {
            const on = prefs.voiceName === v.id;
            return (
              <Pressable
                key={v.id || 'default'}
                onPress={() => choose(v.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  minHeight: 52,
                  paddingHorizontal: 14,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: colors.line,
                  backgroundColor: pressed ? colors.surface2 : 'transparent',
                })}
              >
                <Txt weight={on ? 'semibold' : 'regular'} tone="inkStrong" style={{ flex: 1 }}>
                  {v.name}
                </Txt>
                {!!v.lang && (
                  <Txt size="small" tone="mute">
                    {v.lang}
                  </Txt>
                )}
                <View style={{ width: 18 }}>{on && <Icon name="check" color={colors.blue} />}</View>
              </Pressable>
            );
          })}
        </Panel>
      </ScrollView>
    </View>
  );
}
