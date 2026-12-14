// Development-only test bench for the speech layer: try speaking, turn listening and one-shot
// listening on a real phone before the Talk and Practice screens use them.
// Reached from Settings in development builds; release builds send it back.
import { Redirect, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/components/ui/Button';
import Panel from '@/components/ui/Panel';
import { Title, Txt } from '@/components/ui/Text';
import {
  createTurnListener,
  englishVoices,
  hasRecognition,
  listenOnce,
  micErrorMessage,
  speak,
  stopListening,
  stopSpeaking,
  supportsRecording,
  type TurnListener,
  type Voice,
} from '@/lib/speech';
import { usePrefs } from '@/state/prefs';
import { useTheme } from '@/lib/theme';

const LINE = "Hi! I'm Sao. Tell me about your day, and take your time.";

function Meter({ level }: { level: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ height: 12, borderRadius: 6, backgroundColor: colors.surface2, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(level * 100)}%`, height: '100%', backgroundColor: colors.blue }} />
    </View>
  );
}

export default function VoiceCheck() {
  if (!__DEV__) return <Redirect href="/" />;
  return <Bench />;
}

function Bench() {
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { prefs } = usePrefs();
  const [voices, setVoices] = useState<Voice[] | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [live, setLive] = useState('');
  const [level, setLevel] = useState(0);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const listenerRef = useRef<TurnListener | null>(null);
  const startedRef = useRef(0);

  const note = (line: string) =>
    setLog((l) => [`${new Date().toLocaleTimeString()}  ${line}`, ...l].slice(0, 12));

  useEffect(() => {
    englishVoices().then(setVoices);
    return () => {
      listenerRef.current?.stop();
      stopListening();
      stopSpeaking();
    };
  }, []);

  async function say() {
    const t = Date.now();
    note('speaking...');
    await speak(LINE, { voiceName: prefs.voiceName, rate: prefs.rate });
    note(`spoke for ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }

  function startTurn() {
    setError('');
    setLive('');
    const listener = createTurnListener({
      record: true,
      onPartial: setLive,
      onLevel: setLevel,
      onFinal: (text, audio) => {
        setListening(false);
        note(`turn after ${((Date.now() - startedRef.current) / 1000).toFixed(1)} s: "${text}"`);
        note(audio ? `recording: ${audio.split('/').pop()}` : 'no recording');
      },
      onError: (code) => {
        setListening(false);
        setError(micErrorMessage(code));
        note(`error: ${code}`);
      },
    });
    listenerRef.current = listener;
    startedRef.current = Date.now();
    setListening(true);
    listener.start();
  }

  async function once() {
    setError('');
    note('listening once...');
    try {
      note(`heard: "${await listenOnce({ onLevel: setLevel })}"`);
    } catch (e) {
      note(`once failed: ${(e as Error).message}`);
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32 }}
    >
      <Panel style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title size="md">Voice check</Title>
          <Button variant="ghost" title="Done" onPress={() => router.back()} />
        </View>
        <Txt size="small" tone="mute">
          Recognition {hasRecognition() ? 'available' : 'NOT available'} · recording{' '}
          {supportsRecording() ? 'supported' : 'not supported'} · {voices ? voices.length : '...'} English
          voices
        </Txt>

        <Txt weight="semibold" tone="inkStrong">
          Speak
        </Txt>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button icon="volume" title="Say a line" onPress={say} />
          <Button variant="ghost" title="Stop" onPress={stopSpeaking} />
        </View>

        <Txt weight="semibold" tone="inkStrong">
          Turn listening (Talk)
        </Txt>
        <Txt size="small" tone="mute">
          Talk, then stay quiet: it sends after 2 s, or 4 s after “...because”.
        </Txt>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          {listening ? (
            <>
              <Button title="Send now" onPress={() => listenerRef.current?.finish()} />
              <Button
                variant="ghost"
                title="Cancel"
                onPress={() => {
                  listenerRef.current?.stop();
                  setListening(false);
                  note('cancelled');
                }}
              />
            </>
          ) : (
            <Button icon="mic" title="Start" onPress={startTurn} />
          )}
          <Button variant="ghost" title="Listen once (Practice)" onPress={once} />
        </View>
        <Meter level={level} />
        {!!live && <Txt>“{live}”</Txt>}
        {!!error && <Txt tone="red">{error}</Txt>}

        <Txt weight="semibold" tone="inkStrong">
          Log
        </Txt>
        {log.map((line, i) => (
          <Txt key={i} size="caption" tone="mute">
            {line}
          </Txt>
        ))}
      </Panel>
    </ScrollView>
  );
}
