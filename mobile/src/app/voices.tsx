// Choosing Sao's voice from the phone's English voices. Tapping one selects it and says a line.
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Body, Button, Heading } from '@/components/ui';
import { englishVoices, speak, type Voice } from '@/speech';
import { usePrefs } from '@/state/prefs';
import { fonts, shape, useTheme } from '@/theme';

const SAMPLE = "Hi, I'm Sao. Let's practise English together.";

export default function Voices() {
  const router = useRouter();
  const { colors } = useTheme();
  const { prefs, update } = usePrefs();
  const [voices, setVoices] = useState<Voice[] | null>(null);

  useEffect(() => {
    englishVoices().then(setVoices);
  }, []);

  function choose(id: string) {
    update({ voiceName: id });
    speak(SAMPLE, { voiceName: id, rate: prefs.rate });
  }

  const options = [{ id: '', name: "Phone's default voice", lang: '' }, ...(voices ?? [])];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top', 'left', 'right']}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 }}
      >
        <Heading>Sao’s voice</Heading>
        <Button label="Done" onPress={() => router.back()} />
      </View>
      <ScrollView
        accessibilityRole="radiogroup"
        accessibilityLabel="Sao's voice"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30, gap: 8 }}
      >
        <Body tone="muted">
          Tap a voice to hear it. More voices can be downloaded in your phone’s settings.
        </Body>
        {voices === null && <Body tone="muted">Loading voices...</Body>}
        {options.map((v) => {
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
                minHeight: shape.touch + 4,
                paddingHorizontal: 14,
                borderRadius: 14,
                borderWidth: 2.5,
                borderColor: colors.line,
                backgroundColor: on ? colors.mint : pressed ? colors.note : colors.surface,
              })}
            >
              <Text
                style={{
                  flex: 1,
                  fontFamily: fonts.bodyBold,
                  fontSize: 16,
                  color: on ? colors.onAccent : colors.ink,
                }}
              >
                {v.name}
              </Text>
              {!!v.lang && (
                <Text
                  style={{ fontFamily: fonts.body, fontSize: 14, color: on ? colors.onAccent : colors.muted }}
                >
                  {v.lang}
                </Text>
              )}
              {on && <Text style={{ color: colors.onAccent }}>✓</Text>}
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
